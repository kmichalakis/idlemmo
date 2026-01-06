import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { View, Text, Button, TouchableOpacity, FlatList, ScrollView, Alert, Modal, TextInput, Image, useWindowDimensions } from 'react-native';
import { useState, useEffect, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import LoginScreen from './src/screens/LoginScreen';
import CreateCharacterScreen from './src/screens/character/CreateCharacterScreen';
import GameMap from './src/components/GameMap';
import "./global.css";

const Stack = createNativeStackNavigator();
const API_URL = 'http://localhost:3000';

// --- Types ---
type Character = any; // simplified for now
type Props = {
  character: Character;
  onAction: (id: string, action: string) => void;
  onCollect: (id: string) => void;
  onMove: (x: number, y: number) => void;
  onEquip: (charId: string, itemId: string) => void;
  onUnequip: (charId: string, itemId: string) => void;
  onTeleport: (charId: string, mapId: string) => void;
  onOpenQuest: (charId: string) => void;
  onOpenMerchant: (charId: string) => void;
  locations: any[];
  currentLocation: any;
  actionTimers: { [key: string]: number };
};

// --- Helper Components ---

const BASE_XP = 100;
const GROWTH_FACTOR = 1.5;

const getXpForNextLevel = (level: number) => level * 100;

// --- Helper for Stats ---
const getEffectiveStats = (character: any) => {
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

const ProgressBar = ({ current, max, label, color = 'bg-medieval-gold', suffix = 'XP' }: any) => {
  const pct = Math.min(100, Math.max(0, (current / max) * 100));
  return (
    <View className="w-full mt-1">
      <View className="flex-row justify-between mb-1">
        <Text className="text-xs text-medieval-wood font-bold">{label}</Text>
        <Text className="text-xs text-medieval-stone">{current} / {max} {suffix}</Text>
      </View>
      <View className="h-2 bg-medieval-stone/30 rounded overflow-hidden border border-medieval-stone/20">
        <View className={`h-full ${color}`} style={{ width: `${pct}%` }} />
      </View>
    </View>
  );
};

const ToastNotification = ({ toast }: { toast: { visible: boolean, message: string } | null }) => {
  if (!toast || !toast.visible) return null;
  return (
    <View className="absolute top-12 left-0 right-0 items-center z-50">
      <View className="bg-medieval-wood/90 px-6 py-3 rounded-full border border-medieval-gold shadow-lg">
        <Text className="text-medieval-paper font-bold">{toast.message}</Text>
      </View>
    </View>
  );
};

const ActionButtons = ({ character, currentLocation, actionTimers, onAction, onTeleport, onOpenQuest, onOpenMerchant }: any) => {
  // Check Cooldowns
  const checkCooldown = (type: string) => {
    const cd = character.cooldowns?.find((c: any) => c.type === type);
    if (cd) {
      const expiry = new Date(cd.expiresAt).getTime();
      const now = new Date().getTime();
      if (expiry > now) {
        const remainingSec = Math.ceil((expiry - now) / 1000);
        const m = Math.floor(remainingSec / 60);
        const s = remainingSec % 60;
        return { active: true, label: `Cooldown: ${m}m ${s}s` };
      }
    }
    return { active: false, label: '' };
  };

  const remainingMs = actionTimers[character.id] || 0;
  const isActing = !!character.currentAction;
  const secondsLeft = (remainingMs / 1000).toFixed(1);

  if (!currentLocation) {
    return <Text className="text-medieval-stone italic">Exploring the wild...</Text>;
  }

  if (currentLocation.type === 'town') {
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

  if (currentLocation.mapId === 'town') {
    if (currentLocation.id === 'town_exit') {
      return (
        <TouchableOpacity
          onPress={() => onTeleport(character.id, 'world_map')}
          className="bg-medieval-wood p-2 rounded border border-medieval-dark"
        >
          <Text className="text-white text-center font-bold">Leave Town</Text>
        </TouchableOpacity>
      );
    }
    if (currentLocation.type === 'merchant') {
      return (
        <TouchableOpacity
          onPress={() => onOpenMerchant(character.id)}
          className="bg-medieval-gold p-2 rounded border border-medieval-wood"
        >
          <Text className="text-medieval-dark text-center font-bold">Trade</Text>
        </TouchableOpacity>
      );
    }
    if (currentLocation.type === 'npc') {
      // Try to find an NPC associated with this location to get specific quest
      const npc = currentLocation.npcs && currentLocation.npcs.length > 0 ? currentLocation.npcs[0].npc : null;

      if (npc) {
        const questSlug = npc.questSlug;
        const isCompleted = character.quests && character.quests.some((cq: any) =>
          cq.quest.slug === questSlug && cq.isCompleted
        );
        if (isCompleted) return <Text className="text-medieval-stone text-center italic">The NPC has nothing more to say.</Text>;
      }

      return (
        <TouchableOpacity
          onPress={() => onOpenQuest(character.id, npc?.questSlug)}
          className="bg-blue-800 p-2 rounded border border-medieval-wood"
        >
          <Text className="text-white text-center font-bold">Talk{npc ? ` to ${npc.name}` : ''}</Text>
        </TouchableOpacity>
      );
    }
  }

  // Town & Portal Handling
  if (currentLocation.type === 'town') {
    return (
      <TouchableOpacity
        onPress={() => onTeleport(character.id, 'town')}
        className="bg-blue-800 p-3 rounded border-b-4 border-blue-900"
      >
        <Text className="text-white text-center font-bold text-lg">Enter Town</Text>
      </TouchableOpacity>
    );
  }

  if (currentLocation.type === 'portal') {
    return (
      <TouchableOpacity
        onPress={() => onTeleport(character.id, 'world_map')}
        className="bg-red-800 p-3 rounded border-b-4 border-red-900"
      >
        <Text className="text-white text-center font-bold text-lg">Leave Town</Text>
      </TouchableOpacity>
    );
  }



  // Multi-Action (Wilderness + NPCs)
  if (currentLocation.type === 'wild' || currentLocation.type === 'wilderness') {
    const action = 'find_enemy';
    const isActive = character.currentAction === action;
    const disabled = (isActing && !isActive) || isActive;

    const stats = getEffectiveStats(character);
    const effectiveLuck = stats.luck;

    let label = 'Find Enemies';
    if (isActive) label = `Searching... ${secondsLeft}s`;

    return (
      <View>
        <TouchableOpacity
          disabled={disabled}
          onPress={() => onAction(character.id, action)}
          className={`p-3 rounded border-b-4 ${disabled ? 'bg-medieval-stone/50 border-medieval-stone' : 'bg-red-700 border-red-900'} mb-2`}
        >
          <Text className="text-white text-center font-bold text-lg">{label}</Text>
        </TouchableOpacity>

        {/* NPCs */}
        {currentLocation.npcs && currentLocation.npcs.map((npcLink: any) => {
          // Check if this NPC's quest is completed
          const questSlug = npcLink.npc.questSlug;
          const isCompleted = character.quests && character.quests.some((cq: any) =>
            cq.quest.slug === questSlug && cq.isCompleted
          );

          if (isCompleted) return null; // Hide button if quest completed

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
        })}

        {currentLocation.enemies && currentLocation.enemies.length > 0 && (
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
        )}
      </View>
    );
  }

  // Dynamic Resource Handling
  if (currentLocation.resourceType) {
    let action = '';
    let actionLabel = '';
    let cooldownKey = currentLocation.resourceType; // Should match what backend uses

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

    if (action) {
      const isActive = character.currentAction === action;
      // Check cooldown using resource key first, or action fallback
      const cd = checkCooldown(cooldownKey) || checkCooldown(action);

      const disabled = (isActing && !isActive) || (isActive) || cd.active;

      let label = actionLabel;
      if (isActive) label = `Working... ${secondsLeft}s`;
      if (cd.active) label = cd.label;

      return (
        <TouchableOpacity
          disabled={disabled}
          onPress={() => onAction(character.id, action)}
          className={`p-3 rounded border-b-4 ${disabled ? 'bg-medieval-stone/50 border-medieval-stone' : 'bg-green-700 border-green-900'}`}
        >
          <Text className="text-white text-center font-bold text-lg">{label}</Text>
        </TouchableOpacity>
      );
    }
  }
  // Fallback
  return <Text className="text-medieval-stone">Nothing to do here ({currentLocation.x}, {currentLocation.y}).</Text>;
};

// Helper to get Icon based on item type/slug
const getItemIcon = (item: any) => {
  if (item.slug.includes('sword') || item.stats?.attack) return '⚔️';
  if (item.slug.includes('shield') || item.stats?.defense) return '🛡️';
  if (item.slug.includes('potion')) return '🧪';
  if (item.slug.includes('wood')) return '🪵';
  if (item.slug.includes('ore') || item.slug.includes('stone')) return '🪨';
  if (item.slug.includes('feather')) return '🪶';
  if (item.slug.includes('meat') || item.slug.includes('egg')) return '🍖';
  if (item.slug.includes('hat') || item.slug.includes('helm')) return '⛑️';
  if (item.slug.includes('boot') || item.slug.includes('sandal')) return '🥾';
  if (item.slug.includes('glove')) return '🧤';
  if (item.slug.includes('ring')) return '💍';
  if (item.slug.includes('necklace') || item.slug.includes('pendant')) return '📿';
  return '📦';
};

// Item Action Modal
const ItemActionModal = ({ modal, onClose, onAction }: any) => {
  const [dropQty, setDropQty] = useState(1);

  useEffect(() => {
    if (modal?.quantity) setDropQty(1);
  }, [modal]);

  if (!modal || !modal.visible) return null;
  const { item, characterId, quantity } = modal;

  const increment = () => setDropQty(prev => Math.min(quantity, prev + 1));
  const decrement = () => setDropQty(prev => Math.max(1, prev - 1));
  const setMax = () => setDropQty(quantity);

  return (
    <View className="absolute inset-0 z-50 bg-black/60 items-center justify-center p-4">
      <View className="bg-medieval-paper w-72 border-2 border-medieval-wood rounded p-4 shadow-xl">
        <Text className="text-lg font-bold text-medieval-wood text-center mb-1">{item.name}</Text>
        <Text className="text-xs text-medieval-stone text-center mb-4 italic">{item.type} (Owned: {quantity})</Text>

        {/* Actions based on type */}
        {item.type === 'equipment' && (
          <TouchableOpacity
            onPress={() => onAction('equip', characterId, item.id)}
            className="bg-green-700 p-2 rounded mb-2"
          >
            <Text className="text-white text-center font-bold">Equip</Text>
          </TouchableOpacity>
        )}

        {(item.type === 'consumable' || item.type === 'potion') && (
          <TouchableOpacity
            onPress={() => onAction('use', characterId, item.id)}
            className="bg-blue-700 p-2 rounded mb-2"
          >
            <Text className="text-white text-center font-bold">Use / Drink</Text>
          </TouchableOpacity>
        )}

        {/* Drop Section */}
        <View className="bg-red-900/10 p-2 rounded mb-2 border border-red-900/30">
          <Text className="text-red-900 font-bold text-center text-xs mb-2">Drop Amount</Text>
          <View className="flex-row justify-center items-center mb-2 space-x-2">
            <TouchableOpacity onPress={decrement} className="bg-medieval-wood p-2 rounded w-8 items-center"><Text className="text-white font-bold">-</Text></TouchableOpacity>
            <Text className="text-medieval-wood font-bold text-lg w-12 text-center">{dropQty}</Text>
            <TouchableOpacity onPress={increment} className="bg-medieval-wood p-2 rounded w-8 items-center"><Text className="text-white font-bold">+</Text></TouchableOpacity>
            <TouchableOpacity onPress={setMax} className="bg-red-800 p-2 rounded ml-2"><Text className="text-white text-xs font-bold">MAX</Text></TouchableOpacity>
          </View>

          <TouchableOpacity
            onPress={() => onAction('drop', characterId, item.id, dropQty)}
            className="bg-red-800 p-2 rounded"
          >
            <Text className="text-white text-center font-bold">Drop {dropQty} Item(s)</Text>
          </TouchableOpacity>
        </View>

        <Button title="Cancel" onPress={onClose} color="#666" />
      </View>
    </View>
  );
};

const InventoryView = ({ inventory, onEquip, onUse, onDrop }: { inventory: any[], onEquip: (c: string, i: string) => void, onUse: (c: string, i: string) => void, onDrop: (c: string, i: string, a: number) => void }) => {
  const unequipped = inventory.filter((i: any) => !i.isEquipped);
  const [actionItem, setActionItem] = useState<any>(null);

  const handleAction = (type: string, charId: string, itemId: string, amount: number = 1) => {
    if (type === 'equip') onEquip(charId, itemId);
    if (type === 'use') onUse(charId, itemId);
    if (type === 'drop') onDrop(charId, itemId, amount);
    setActionItem(null);
  };

  // Responsive Grid
  const { width } = useWindowDimensions();
  const numColumns = width > 600 ? 10 : 5; // Landscape vs Portrait
  const gap = 4;
  // Calculate item size: (total width - (gaps * (cols - 1)) - padding) / cols
  // Simplified: roughly 1/cols minus a bit
  const itemWidthPercent = width > 600 ? '9%' : '19%';

  return (
    <View>
      <Text className="text-xl font-bold text-medieval-wood mb-2">Inventory</Text>

      <ItemActionModal
        modal={actionItem}
        onClose={() => setActionItem(null)}
        onAction={handleAction}
      />

      <FlatList
        key={numColumns} // Force re-render on orientation change
        data={unequipped}
        keyExtractor={(i) => i.id}
        numColumns={numColumns}
        columnWrapperStyle={{ gap }}
        renderItem={({ item }) => {
          if (!item || !item.item) return null;
          const bgClass = item.item.rarity === 'rare' ? 'bg-blue-100' :
            item.item.rarity === 'legendary' ? 'bg-yellow-100' : 'bg-medieval-paper';

          return (
            <TouchableOpacity
              onPress={() => setActionItem({ visible: true, item: item.item, quantity: item.quantity, characterId: item.characterId })}
              style={{ width: `${100 / numColumns - 2}%` }} // Dynamic width style instead of class
              className={`aspect-square mb-1 p-1 rounded border border-medieval-wood relative ${bgClass} items-center justify-between overflow-hidden`}
            >
              {/* Qty Badge */}
              <View className="absolute top-0 right-0 bg-medieval-wood px-1 rounded-bl shadow-sm z-10">
                <Text className="text-[6px] text-white font-bold">x{item.quantity}</Text>
              </View>

              {/* Name */}
              <Text className="text-[6px] font-bold text-medieval-dark text-center mt-3 leading-tight" numberOfLines={1}>
                {item.item.name}
              </Text>

              {/* Icon */}
              <Text className="text-xl -my-1">{getItemIcon(item.item)}</Text>

              {/* Type & Stats */}
              <View className="items-center w-full">
                <Text className="text-[5px] uppercase text-medieval-stone mb-[1px]">{item.item.type.substring(0, 4)}</Text>
                {item.item.stats && (
                  <Text className="text-[5px] text-medieval-wood font-bold" numberOfLines={1}>
                    {Object.entries(item.item.stats).map(([k, v]) => `+${v} ${k.substring(0, 1)}`).join(',')}
                  </Text>
                )}
              </View>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={<Text className="text-center text-medieval-stone italic mt-4">Bag is empty.</Text>}
      />
    </View>
  );
};


const GearView = ({ inventory, onOpenGear, onOpenEquip, character }: { inventory: any[], onOpenGear: (item: any) => void, onOpenEquip: (slot: string) => void, character: any }) => {
  const equipped = inventory.filter((i: any) => i.isEquipped);

  // Helper to find item in slot
  const getItem = (slot: string) => equipped.find((i: any) => i.item.slot === slot);

  // Calculate Total Stats
  const baseStats = {
    vitality: character.vitality || 1,
    attack: character.attack || 1,
    defense: character.defense || 1,
    luck: character.luck || 1,
    speed: character.speed || 1,
    maxHp: character.maxHp || 15
  };

  const bonusStats: any = { vitality: 0, attack: 0, defense: 0, luck: 0, speed: 0 };

  equipped.forEach((eq: any) => {
    if (eq.item.stats) {
      Object.entries(eq.item.stats).forEach(([key, val]) => {
        if (bonusStats[key] !== undefined) bonusStats[key] += (val as number);
      });
    }
  });

  // Add Active Buffs to Stats
  if (character.buffs) {
    character.buffs.forEach((buff: any) => {
      if (buff.stat && buff.val) {
        if (bonusStats[buff.stat] !== undefined) bonusStats[buff.stat] += buff.val;
      }
    });
  }

  const totalStats = {
    vitality: baseStats.vitality + bonusStats.vitality,
    attack: baseStats.attack + bonusStats.attack,
    defense: baseStats.defense + bonusStats.defense,
    luck: baseStats.luck + bonusStats.luck,
    speed: baseStats.speed + bonusStats.speed,
  };

  // Render a Slot Box
  const Slot = ({ label, slotName }: { label: string, slotName: string }) => {
    const item = getItem(slotName);
    return (
      <TouchableOpacity
        onPress={() => item ? onOpenGear(item) : onOpenEquip(slotName)}
        className={`w-[30%] h-24 bg-medieval-paper border m-1 items-center justify-center relative ${item ? 'border-medieval-gold' : 'border-medieval-stone/50'}`}
      >
        <Text className="text-[10px] text-medieval-stone absolute top-1">{label}</Text>
        {item ? (
          <View className="items-center w-full px-1">
            <Text className="text-xs text-medieval-wood font-bold text-center" numberOfLines={2}>{item.item.name}</Text>
            <Text className="text-[8px] text-blue-800 mt-1">Info</Text>
          </View>
        ) : (
          <Text className="text-medieval-stone/30 text-2xl font-bold">+</Text>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <ScrollView>
      <Text className="text-xl font-bold text-medieval-wood mb-2">Equipment</Text>

      {/* Stats Panel */}
      <View className="bg-medieval-stone/10 p-3 rounded mb-4 border border-medieval-stone/30">
        <Text className="font-bold text-medieval-dark mb-2 border-b border-medieval-stone/20 pb-1">Attributes</Text>
        <View className="flex-row flex-wrap">
          <View className="w-1/2 mb-1"><Text>❤️ Vit: {totalStats.vitality} <Text className="text-xs text-green-700">({baseStats.vitality}+{bonusStats.vitality})</Text></Text></View>
          <View className="w-1/2 mb-1"><Text>⚔️ Atk: {totalStats.attack} <Text className="text-xs text-green-700">({baseStats.attack}+{bonusStats.attack})</Text></Text></View>
          <View className="w-1/2 mb-1"><Text>🛡️ Def: {totalStats.defense} <Text className="text-xs text-green-700">({baseStats.defense}+{bonusStats.defense})</Text></Text></View>
          <View className="w-1/2 mb-1"><Text>🍀 Lck: {totalStats.luck} <Text className="text-xs text-green-700">({baseStats.luck}+{bonusStats.luck})</Text></Text></View>
          <View className="w-1/2 mb-1"><Text>⚡ Spd: {totalStats.speed} <Text className="text-xs text-green-700">({baseStats.speed}+{bonusStats.speed})</Text></Text></View>
        </View>
      </View>

      {/* Active Buffs */}
      {character.buffs && character.buffs.length > 0 && (
        <View className="bg-blue-900/10 p-3 rounded mb-4 border border-blue-900/30">
          <Text className="font-bold text-blue-900 mb-2 border-b border-blue-900/20 pb-1">Active Effects</Text>
          {character.buffs.map((buff: any, i: number) => (
            <Text key={i} className="text-medieval-wood text-xs mb-1">
              • {buff.name || 'Unknown Effect'}: +{buff.val} {buff.stat} ({buff.duration} battles left)
            </Text>
          ))}
        </View>
      )}

      {/* Paper Doll */}
      <View className="items-center">
        {/* Head */}
        <View className="flex-row justify-center w-full">
          <Slot label="Helmet" slotName="head" />
        </View>

        {/* Upper Body */}
        <View className="flex-row justify-center w-full">
          <Slot label="Left Hand" slotName="left_hand" />
          <Slot label="Blouse" slotName="chest" />
          <Slot label="Right Hand" slotName="right_hand" />
        </View>

        {/* Lower Body */}
        <View className="flex-row justify-center w-full">
          <Slot label="Gloves" slotName="hands" />
          <Slot label="Trousers" slotName="legs" />
          <Slot label="Shoes" slotName="feet" />
        </View>

        {/* Accessories */}
        <View className="flex-row justify-center w-full">
          <Slot label="Necklace" slotName="necklace" />
          <Slot label="Pendant" slotName="pendant" />
          <Slot label="Ring" slotName="ring" />
        </View>

        {/* Tools */}
        <View className="flex-row justify-center w-full mt-2 border-t border-medieval-stone/20 pt-2">
          <Slot label="Tool 1" slotName="tool" />
          {/* Note: logic for 'tool_2' requires backend support or filtered access. 
                 Current `getItem` finds *first* match. 
                 To support 2 tools, we need `getAll('tool')`. 
                 For now, just one tool slot visually or I modify `getItem` to support index.
              */}
        </View>
      </View>

    </ScrollView>
  );
}

interface SkillsViewProps {
  skills: any[];
  inventory: any[];
  buffs: any[];
}

const SkillsView = ({ skills, inventory, buffs }: { skills: any[], inventory: any[], buffs: any[] }) => {
  // Helper to find tool bonuses
  // Helper to find bonuses from Gear AND Buffs
  const getBonus = (skillType: string) => {
    let bonus = 0;

    // 1. Gear Bonuses
    if (inventory) {
      const equipped = inventory.filter((i: any) => i.isEquipped);
      for (const eq of equipped) {
        if (eq.item.stats && eq.item.stats[skillType]) {
          bonus += eq.item.stats[skillType];
        }
      }
    }

    // 2. Buff Bonuses
    if (buffs) {
      for (const buff of buffs) {
        if (buff.stat === skillType) {
          bonus += buff.val;
        }
      }
    }

    return bonus;
  };

  return (
    <View>
      <Text className="text-xl font-bold text-medieval-wood mb-2">Skills</Text>

      {/* Skills List */}
      {skills && skills.length > 0 ? (
        skills.map((skill: any) => {
          const bonus = getBonus(skill.type);
          return (
            <View key={skill.id} className="bg-medieval-paper border border-medieval-stone/50 p-3 mb-2 rounded">
              <View className="flex-row justify-between mb-1">
                <Text className="text-medieval-dark font-bold capitalize">{skill.type}</Text>
                <View className="flex-row">
                  <Text className="text-medieval-wood font-bold">Lvl {skill.level}</Text>
                  {bonus > 0 && <Text className="text-green-700 ml-1">(+{bonus})</Text>}
                </View>
              </View>
              <ProgressBar
                current={skill.experience}
                max={getXpForNextLevel(skill.level)}
                label="Experience"
                color="bg-blue-600"
              />
            </View>
          );
        })
      ) : (
        <Text className="text-medieval-stone italic">No skills learned yet.</Text>
      )}

      {/* Active Buffs (Requested to be seen here) */}
      {buffs && buffs.length > 0 && (
        <View className="bg-blue-900/10 p-3 rounded mb-4 border border-blue-900/30 mt-4">
          <Text className="font-bold text-blue-900 mb-2 border-b border-blue-900/20 pb-1">Active Potions</Text>
          {buffs.map((buff: any, i: number) => (
            <Text key={i} className="text-medieval-wood text-xs mb-1">
              • {buff.name || 'Effect'}: +{buff.val} {buff.stat} ({buff.duration} battles left)
            </Text>
          ))}
        </View>
      )}
    </View>
  );
};



const StatsView = ({ character }: { character: any }) => {
  const killCounts = character.killCounts || {};
  const gatherCounts = character.gatherCounts || {};

  return (
    <View>
      <Text className="text-xl font-bold text-medieval-wood mb-2">Statistics</Text>

      <View className="mb-4 bg-medieval-paper border border-medieval-stone/50 p-3 rounded">
        <Text className="font-bold text-medieval-dark mb-2">Enemies Defeated</Text>
        {Object.keys(killCounts).length > 0 ? (
          Object.entries(killCounts).map(([key, count]: any) => (
            <View key={key} className="flex-row justify-between border-b border-medieval-stone/10 py-1">
              <Text className="text-medieval-wood capitalize">{key.replace('_', ' ')}</Text>
              <Text className="font-bold text-medieval-dark">{count}</Text>
            </View>
          ))
        ) : <Text className="text-medieval-stone italic">No kills yet.</Text>}
      </View>

      <View className="mb-4 bg-medieval-paper border border-medieval-stone/50 p-3 rounded">
        <Text className="font-bold text-medieval-dark mb-2">Resources Gathered</Text>
        {Object.keys(gatherCounts).length > 0 ? (
          Object.entries(gatherCounts).map(([key, count]: any) => (
            <View key={key} className="flex-row justify-between border-b border-medieval-stone/10 py-1">
              <Text className="text-medieval-wood capitalize">{key.replace('_', ' ')}</Text>
              <Text className="font-bold text-medieval-dark">{count}</Text>
            </View>
          ))
        ) : <Text className="text-medieval-stone italic">No resources gathered yet.</Text>}
      </View>
    </View>
  )
};

const LogsView = ({ logs }: { logs: any[] }) => (
  <View>
    <Text className="text-xl font-bold text-medieval-wood mb-2">Adventure Log</Text>
    <FlatList
      data={logs}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <Text className="text-medieval-stone mb-1 text-xs">
          {new Date(item.createdAt).toLocaleTimeString()} - {item.message}
        </Text>
      )}
      ListEmptyComponent={<Text className="text-medieval-stone italic">No history yet.</Text>}
    />
  </View>
);

const QuestsView = ({ quests, inventory, onTeleport }: { quests: any[], inventory: any[], onTeleport: (x: number, y: number) => void }) => {
  return (
    <View>
      <Text className="text-xl font-bold text-medieval-wood mb-2">Active Quests</Text>
      {(!quests || quests.length === 0) ? (
        <Text className="text-medieval-stone italic">No active quests.</Text>
      ) : (
        quests.map((cq: any) => {
          const quest = cq.quest;
          const npc = quest.npcs?.[0]; // Assuming 1 NPC for now
          const location = npc?.locations?.[0]?.location;

          return (
            <View key={cq.id} className="bg-medieval-paper border border-medieval-stone/50 p-3 mb-2 rounded">
              <Text className="text-lg font-bold text-medieval-dark">{quest.title}</Text>
              <Text className="text-medieval-stone text-xs mb-2 italic">{quest.description}</Text>

              {/* Requirements */}
              {quest.requirements && (
                <View className="mb-2 bg-medieval-stone/10 p-2 rounded">
                  <Text className="font-bold text-medieval-wood text-xs mb-1">Requirements:</Text>
                  {Object.entries(quest.requirements).map(([slug, qty]: any) => {
                    const itemInBag = inventory.find((i: any) => i.item.slug === slug);
                    const currentQty = itemInBag ? itemInBag.quantity : 0;
                    const isMet = currentQty >= qty;
                    return (
                      <Text key={slug} className={`text-xs ${isMet ? 'text-green-700' : 'text-red-700'}`}>
                        • {slug.replace('_', ' ')}: {currentQty}/{qty} {isMet ? '✔' : ''}
                      </Text>
                    );
                  })}
                </View>
              )}

              {/* Turn-in Info */}
              {npc && (
                <View className="mt-1 flex-row justify-between items-center">
                  <Text className="text-xs text-blue-800 font-bold flex-1">
                    Turn in to: {npc.name} {location ? `at ${location.name} (${location.x}, ${location.y})` : ''}
                  </Text>
                  {location && (
                    <TouchableOpacity
                      onPress={() => onTeleport(location.x, location.y)}
                      className="bg-medieval-wood px-2 py-1 rounded ml-2"
                    >
                      <Text className="text-xs text-white">Teleport</Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </View>
          );
        })
      )}
    </View>
  );
};

const TabBar = ({ activeTab, onTabChange }: { activeTab: string, onTabChange: (t: string) => void }) => (
  <View className="flex-row mb-4 border-b border-medieval-wood">
    {['map', 'quests', 'inventory', 'gear', 'skills', 'stats', 'logs'].map((tab) => (
      <TouchableOpacity
        key={tab}
        onPress={() => onTabChange(tab)}
        className={`flex-1 p-2 ${activeTab === tab ? 'bg-medieval-wood' : 'bg-medieval-paper'}`}
      >
        <Text className={`text-center font-bold capitalize ${activeTab === tab ? 'text-white' : 'text-medieval-wood'} text-[10px]`}>
          {tab}
        </Text>
      </TouchableOpacity>
    ))}
  </View>
);

// --- Main Screen ---

const JournalModal = ({ modal, onClose, completedQuests }: any) => {
  if (!modal || !modal.visible) return null;

  return (
    <View className="absolute inset-0 z-50 bg-black/50 items-center justify-center p-4">
      <View className="bg-medieval-paper w-full max-w-lg border-2 border-medieval-wood rounded p-6 shadow-xl h-3/4">
        <Text className="text-2xl font-bold text-medieval-wood mb-4 text-center">Quest Journal</Text>
        <Text className="text-sm text-medieval-stone text-center italic mb-4">Chronicles of your Heroic Deeds</Text>

        {completedQuests.length === 0 ? (
          <Text className="text-medieval-stone text-center italic mt-10">No completed quests yet.</Text>
        ) : (
          <FlatList
            data={completedQuests}
            keyExtractor={(item: any) => item.id}
            renderItem={({ item }: { item: any }) => (
              <View className="bg-white/40 p-3 rounded mb-2 border border-medieval-wood/20">
                <Text className="font-bold text-medieval-dark text-lg">{item.quest.title}</Text>
                <Text className="text-xs text-medieval-stone italic mb-2">Completed on {new Date(item.completedAt).toLocaleDateString()}</Text>
                <Text className="text-sm text-medieval-wood mb-2">{item.quest.description}</Text>

                {item.quest.rewards && (
                  <View className="bg-medieval-gold/10 p-2 rounded">
                    <Text className="text-xs font-bold text-medieval-gold">Rewards Earned:</Text>
                    <Text className="text-xs text-medieval-stone">
                      {Object.entries(item.quest.rewards).map(([k, v]) => `${v} ${k}`).join(', ')}
                    </Text>
                  </View>
                )}
              </View>
            )}
          />
        )}
        <View className="mt-4">
          <Button title="Close" onPress={onClose} color="#8b5a2b" />
        </View>
      </View>
    </View>
  );
};

const CharacterView = ({
  character, currentLocation, locations, actionTimers, activeQuests,
  onMove, onAction, onTeleport, onEquip, onOpenGear, onOpenEquip, onOpenQuest, onOpenMerchant, onUse, onDrop
}: any) => {
  const [activeTab, setActiveTab] = useState('map'); // 'map' | 'quests'
  const [journalVisible, setJournalVisible] = useState(false);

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
          <TouchableOpacity onPress={() => setJournalVisible(true)}>
            <Text className="text-xs text-blue-800 underline mt-1">📜 Journal</Text>
          </TouchableOpacity>
        </View>
      </View>

      <JournalModal
        modal={{ visible: journalVisible }}
        onClose={() => setJournalVisible(false)}
        completedQuests={completedQuests}
      />

      {/* Map Actions (only visible on map tab) */}
      {activeTab === 'map' && (
        <View className="my-2">
          <ActionButtons
            character={character}
            currentLocation={currentLocation}
            actionTimers={actionTimers}
            onAction={onAction}
            onTeleport={onTeleport}
            onOpenQuest={onOpenQuest}
            onOpenMerchant={onOpenMerchant}
          />
        </View>
      )}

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
        {activeTab === 'skills' && <SkillsView skills={character.skills} inventory={character.inventory} buffs={character.buffs} />}
        {activeTab === 'stats' && <StatsView character={character} />}
        {activeTab === 'logs' && <LogsView logs={character.logs} />}
      </View>
    </View>
  );
};

// --- Modals ---

const QuestModal = ({ modal, onClose, onAction }: any) => {
  if (!modal || !modal.visible) return null;
  const { quest, characterId } = modal;
  const accepted = quest.characterQuests && quest.characterQuests.length > 0;
  const completed = accepted && quest.characterQuests[0].isCompleted;

  return (
    <View className="absolute inset-0 z-50 bg-black/50 items-center justify-center p-4">
      <View className="bg-medieval-paper w-full max-w-sm border-2 border-medieval-wood rounded p-6 shadow-xl">
        <Text className="text-2xl font-bold text-medieval-wood mb-2">{quest.title}</Text>
        <Text className="text-medieval-stone italic mb-4">{quest.description}</Text>

        <View className="mb-4 bg-medieval-stone/10 p-3 rounded">
          <Text className="font-bold text-medieval-dark mb-1">Requirements:</Text>
          {quest.requirements ? Object.entries(quest.requirements).map(([key, val]) => (
            <Text key={key} className="text-medieval-wood capitalize">- {String(val)} {key.replace('_', ' ')}</Text>
          )) : <Text className="text-medieval-stone text-xs">None</Text>}
        </View>

        <View className="mb-6 bg-medieval-stone/10 p-3 rounded">
          <Text className="font-bold text-medieval-dark mb-1">Rewards:</Text>
          {quest.rewards ? Object.entries(quest.rewards).map(([key, val]) => (
            <Text key={key} className="text-medieval-wood capitalize">- {String(val)} {key.replace('_', ' ')}</Text>
          )) : <Text className="text-medieval-stone text-xs">Nothing</Text>}
        </View>

        <View className="flex-row justify-end space-x-2">
          <Button title="Close" onPress={onClose} color="#666" />
          {completed ? (
            <Text className="text-green-700 font-bold self-center ml-2">Completed</Text>
          ) : accepted ? (
            <Button title="Complete" onPress={() => onAction(characterId, 'complete', quest.id)} color="#2f855a" />
          ) : (
            <Button title="Accept" onPress={() => onAction(characterId, 'accept', quest.id)} color="#8b5a2b" />
          )}
        </View>
      </View>
    </View>
  );
};

const MerchantModal = ({ modal, onClose, onBuy }: any) => {
  if (!modal || !modal.visible) return null;
  const { items, characterId } = modal;

  return (
    <View className="absolute inset-0 z-50 bg-black/50 items-center justify-center p-4">
      <View className="bg-medieval-paper w-full max-w-sm border-2 border-medieval-wood rounded p-6 shadow-xl h-3/4">
        <Text className="text-2xl font-bold text-medieval-wood mb-4 text-center">General Store</Text>
        <FlatList
          data={items}
          keyExtractor={i => i.id}
          renderItem={({ item }) => (
            <View className="flex-row justify-between items-center bg-white/50 p-3 rounded mb-2 border border-medieval-stone/20">
              <View>
                <Text className="font-bold text-medieval-dark">{item.name}</Text>
                <Text className="text-xs text-medieval-stone">Price: {item.price}g</Text>
                {item.stats && <Text className="text-xs text-blue-800">Stats: {JSON.stringify(item.stats)}</Text>}
              </View>
              <TouchableOpacity
                onPress={() => onBuy(characterId, item.slug)}
                className="bg-yellow-600 px-3 py-1 rounded"
              >
                <Text className="text-white font-bold">Buy</Text>
              </TouchableOpacity>
            </View>
          )}
        />
        <Button title="Close" onPress={onClose} color="#666" />
      </View>
    </View>
  );
};


const GearModal = ({ modal, onClose, onUnequip }: any) => {
  if (!modal || !modal.visible) return null;
  const { item } = modal;

  return (
    <View className="absolute inset-0 z-50 bg-black/50 items-center justify-center p-4">
      <View className="bg-medieval-paper w-full max-w-sm border-2 border-medieval-wood rounded p-6 shadow-xl">
        <Text className="text-2xl font-bold text-medieval-wood mb-2 text-center">{item.item.name}</Text>
        <Text className="text-medieval-stone text-center mb-4 capitalize">Slot: {item.item.slot}</Text>

        <View className="mb-6 bg-medieval-stone/10 p-3 rounded">
          <Text className="font-bold text-medieval-dark mb-1">Attributes:</Text>
          {item.item.stats ? Object.entries(item.item.stats).map(([key, val]) => (
            <Text key={key} className="text-medieval-wood capitalize">- {String(val)} {key}</Text>
          )) : <Text className="text-medieval-stone text-xs">No stats</Text>}
        </View>

        <View className="flex-row justify-center space-x-4">
          <Button title="Close" onPress={onClose} color="#666" />
          <Button title="Unequip" onPress={() => { onUnequip(item.characterId, item.item.id); onClose(); }} color="#c53030" />
        </View>
      </View>
    </View>
  );
};

const BattleModal = ({ modal, onClose }: any) => {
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

const EquipModal = ({ modal, onClose, onEquip, inventory }: any) => {
  if (!modal || !modal.visible) return null;
  const { slot, characterId } = modal;

  // Filter inventory for equippable items for this slot
  const equippable = inventory.filter((i: any) =>
    !i.isEquipped &&
    i.item.type === 'equipment' &&
    i.item.slot === slot
  );

  return (
    <View className="absolute inset-0 z-50 bg-black/50 items-center justify-center p-4">
      <View className="bg-medieval-paper w-full max-w-sm border-2 border-medieval-wood rounded p-6 shadow-xl h-3/4">
        <Text className="text-2xl font-bold text-medieval-wood mb-4 text-center">Equip {slot}</Text>

        {equippable.length === 0 ? (
          <Text className="text-medieval-stone text-center italic mt-4">No gear found for this slot.</Text>
        ) : (
          <FlatList
            data={equippable}
            keyExtractor={i => i.id}
            renderItem={({ item }) => (
              <View className="flex-row justify-between items-center bg-white/50 p-3 rounded mb-2 border border-medieval-stone/20">
                <View>
                  <Text className="font-bold text-medieval-dark">{item.item.name}</Text>
                  {item.item.stats && (
                    <Text className="text-xs text-medieval-stone">
                      {Object.entries(item.item.stats).map(([k, v]) => `+${v} ${k}`).join(', ')}
                    </Text>
                  )}
                </View>
                <TouchableOpacity
                  onPress={() => { onEquip(characterId, item.item.id); onClose(); }}
                  className="bg-green-700 px-3 py-1 rounded"
                >
                  <Text className="text-white font-bold">Equip</Text>
                </TouchableOpacity>
              </View>
            )}
          />
        )}
        <Button title="Close" onPress={onClose} color="#666" />
      </View>
    </View>
  );
};

function HomeScreen({ navigation }: any) {
  const { signOut, userToken } = useAuth();
  const [characters, setCharacters] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [locations, setLocations] = useState<any[]>([]);
  const [activeQuests, setActiveQuests] = useState<any[]>([]);

  // Computed State
  const [currentLocation, setCurrentLocation] = useState<any>(null);

  // UI State
  const [toast, setToast] = useState<{ visible: boolean, message: string } | null>(null);
  const [actionTimers, setActionTimers] = useState<{ [key: string]: number }>({});
  const [questModal, setQuestModal] = useState<{ visible: boolean, quest: any, characterId?: string } | null>(null);
  const [merchantModal, setMerchantModal] = useState<{ visible: boolean, items: any[], characterId: string } | null>(null);
  const [gearModal, setGearModal] = useState<{ visible: boolean, item: any } | null>(null);
  const [equipModal, setEquipModal] = useState<{ visible: boolean, slot: string, characterId: string } | null>(null);
  const [battleModal, setBattleModal] = useState<{ visible: boolean, data: any } | null>(null);

  const showToast = (message: string) => {
    setToast({ visible: true, message });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchCharacters = async () => {
    try {
      const res = await fetch(`${API_URL}/characters`, { headers: { 'Authorization': `Bearer ${userToken}` } });
      if (res.ok) {
        const data = await res.json();
        setCharacters(data);
        if (data.length > 0) fetchActiveQuests(data[0].id);
      }
    } catch (e) { console.error(e); } finally { setLoading(false); }
  };

  const fetchActiveQuests = async (characterId: string) => {
    try {
      const res = await fetch(`${API_URL}/quests?type=active&characterId=${characterId}`, { headers: { 'Authorization': `Bearer ${userToken}` } });
      if (res.ok) setActiveQuests(await res.json());
    } catch (e) { console.error(e); }
  };

  const fetchLocations = async () => {
    try {
      const res = await fetch(`${API_URL}/game/map`, { headers: { 'Authorization': `Bearer ${userToken}` } });
      if (res.ok) setLocations(await res.json());
    } catch (e) { console.error(e); }
  };

  useFocusEffect(useCallback(() => { fetchCharacters(); fetchLocations(); }, []));

  useEffect(() => {
    if (characters.length > 0 && locations.length > 0) {
      const char = characters[0];
      const loc = locations.find((l: any) => l.x === char.x && l.y === char.y);
      setCurrentLocation(loc || null);
    } else { setCurrentLocation(null); }
  }, [characters, locations]);

  // Action Timer Logic
  useEffect(() => {
    const activeChar = characters[0];
    if (activeChar?.currentAction && activeChar.actionStartTime) {
      const interval = setInterval(() => {
        const now = new Date();
        const start = new Date(activeChar.actionStartTime);
        const elapsed = now.getTime() - start.getTime();
        const remaining = Math.max(0, 2000 - elapsed);
        setActionTimers(prev => ({ ...prev, [activeChar.id]: remaining }));
        if (elapsed >= 2000) {
          handleCollect(activeChar.id);
          clearInterval(interval);
        }
      }, 100);
      return () => clearInterval(interval);
    } else {
      setActionTimers(prev => ({ ...prev, [characters[0]?.id]: 0 }));
    }
  }, [characters]);

  // --- Handlers ---

  const handleAction = async (characterId: string, action: string) => {
    try {
      const res = await fetch(`${API_URL}/game/action/start`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userToken}` },
        body: JSON.stringify({ characterId, action })
      });
      if (res.ok) fetchCharacters();
      else { const err = await res.json(); showToast(err.error || 'Action failed'); }
    } catch (e) { showToast('Network error'); }
  };

  const handleCollect = async (characterId: string) => {
    try {
      const res = await fetch(`${API_URL}/game/action/collect`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userToken}` },
        body: JSON.stringify({ characterId })
      });
      if (res.ok) {
        const data = await res.json();
        if (data.battle) {
          // Start Battle Simulation
          const battleRes = await fetch(`${API_URL}/game/battle/start`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userToken}` },
            body: JSON.stringify({ characterId, enemyId: data.enemy.id })
          });

          if (battleRes.ok) {
            const battleData = await battleRes.json();
            setBattleModal({ visible: true, data: battleData.result });
          } else {
            showToast('Battle start failed.');
          }
          fetchCharacters();
          return;
        }

        if (!data.rewards) { console.warn('No rewards:', data); return; }
        const { item, quantity, xp, skill } = data.rewards;
        const itemName = item ? item.replace('_', ' ') : 'Item';
        showToast(`+${quantity} ${itemName}, +${xp} ${skill} XP`);
        fetchCharacters();
      } else {
        const err = await res.json();
        // If error is 500 or unknown, we should probably fetchCharacters to sync state
        // If error is "Action not finished yet", do nothing (let timer loop continue)
        if (err.error !== 'Action not finished yet') {
          console.error('Collect failed:', err);
          showToast(err.error || 'Collection Failed');
          // Sync state to remove stuck timer if action is actually gone
          fetchCharacters();
        }
      }
    } catch (e) {
      console.error(e);
      // On network error, we might want to retry or just stop
    }
  };

  const handleUseItem = async (characterId: string, itemId: string) => {
    try {
      const res = await fetch(`${API_URL}/game/item/use`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userToken}` },
        body: JSON.stringify({ characterId, itemId })
      });
      if (res.ok) {
        const data = await res.json();
        showToast(data.message || 'Item Used');
        fetchCharacters();
      } else {
        const err = await res.json();
        showToast(err.error || 'Failed to use item');
      }
    } catch (e) { showToast('Network error'); }
  };

  const handleMove = async (x: number, y: number) => {
    const activeChar = characters[0];

    // Check if clicking current location -> TRIGGER ACTION
    if (activeChar.x === x && activeChar.y === y) {
      const location = locations.find((l: any) => l.x === x && l.y === y);
      if (location?.resourceType) {
        let action = '';
        // Map resources to actions
        if (location.resourceType.includes('wood')) action = 'woodcutting';
        if (location.resourceType.includes('ore')) action = 'mining';

        if (action) {
          handleAction(activeChar.id, action);
          return;
        }
      }
      return; // Already there, nothing to do
    }

    // Optimistic Update
    const prevCharacters = [...characters];
    setCharacters(prev => prev.map(c =>
      c.id === activeChar.id ? { ...c, x, y } : c
    ));

    try {
      const res = await fetch(`${API_URL}/game/move`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userToken}` },
        body: JSON.stringify({ characterId: activeChar.id, x, y })
      });
      if (res.ok) {
        // Optimistic update is sufficient for local movement.
        // But we should refresh locations in case we discovered new tiles or to sync enemies
        fetchLocations();
      } else {
        const err = await res.json();
        showToast(err.error || 'Cannot move');
        // Revert on failure
        setCharacters(prevCharacters);
      }
    } catch (e) {
      // Revert on failure
      setCharacters(prevCharacters);
    }
  };

  const handleTeleport = async (characterId: string, targetMap?: string, x?: number, y?: number) => {
    try {
      const res = await fetch(`${API_URL}/game/teleport`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userToken}` },
        body: JSON.stringify({ characterId, targetMap, x, y })
      });
      if (res.ok) { fetchCharacters(); fetchLocations(); }
      else { const err = await res.json(); showToast(err.error || 'Teleport failed'); }
    } catch (e) { console.error(e); }
  };

  const handleEquip = async (characterId: string, itemId: string) => {
    try {
      const res = await fetch(`${API_URL}/inventory/equip`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userToken}` },
        body: JSON.stringify({ characterId, itemId })
      });
      if (res.ok) { showToast('Equipped!'); fetchCharacters(); }
      if (res.ok) { showToast('Equipped!'); fetchCharacters(); }
      else { const err = await res.json(); showToast(err.error || 'Failed to equip'); }
    } catch (e) { console.error(e); }
  };

  const handleDrop = async (characterId: string, itemId: string, amount: number = 1) => {
    try {
      const res = await fetch(`${API_URL}/inventory/drop`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userToken}` },
        body: JSON.stringify({ characterId, itemId, amount })
      });
      if (res.ok) { showToast(`Dropped ${amount} item(s)`); fetchCharacters(); }
      else { const err = await res.json(); showToast(err.error || 'Failed to drop'); }
    } catch (e) { console.error(e); }
  };



  const handleUnequip = async (characterId: string, itemId: string) => {
    try {
      const res = await fetch(`${API_URL}/inventory/unequip`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userToken}` },
        body: JSON.stringify({ characterId, itemId })
      });
      if (res.ok) { showToast('Unequipped!'); fetchCharacters(); }
      else { const err = await res.json(); showToast(err.error || 'Failed to unequip'); }
    } catch (e) { console.error(e); }
  };

  const handleOpenQuest = async (characterId: string, questSlug?: string) => {
    try {
      const res = await fetch(`${API_URL}/quests?characterId=${characterId}`, { headers: { 'Authorization': `Bearer ${userToken}` } });
      const quests = await res.json();

      let quest = null;
      if (questSlug) {
        quest = quests.find((q: any) => q.slug === questSlug);
      } else {
        // Fallback or default behavior (maybe Smith Request for town?)
        // Or just pick first relevant one?
        quest = quests.find((q: any) => q.slug === 'smith_request');
      }

      if (quest) setQuestModal({ visible: true, quest: { ...quest }, characterId });
      else showToast('Quest not found or unavailable.');
    } catch (e) { showToast('Failed to load quests'); }
  };

  const handleQuestAction = async (characterId: string, action: 'accept' | 'complete', questId: string) => {
    try {
      const endpoint = action === 'accept' ? 'accept' : 'complete';
      const res = await fetch(`${API_URL}/quests/${endpoint}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userToken}` },
        body: JSON.stringify({ characterId, questId })
      });
      if (res.ok) {
        const data = await res.json();
        showToast(data.message || 'Quest Updated');
        setQuestModal(null);
        fetchCharacters();
      } else {
        const err = await res.json();
        showToast(err.error || 'Quest action failed');
      }
    } catch (e) { console.error(e); }
  };

  const openMerchant = async (characterId: string) => {
    try {
      const res = await fetch(`${API_URL}/merchant/items?characterId=${characterId}`, { headers: { 'Authorization': `Bearer ${userToken}` } });
      if (res.ok) {
        const items = await res.json();
        setMerchantModal({ visible: true, items, characterId });
      } else {
        const err = await res.json();
        showToast(err.error || 'Failed to contact merchant');
      }
    } catch (e) { showToast('Failed to contact merchant'); }
  };

  const handleBuy = async (characterId: string, itemSlug: string) => {
    try {
      const res = await fetch(`${API_URL}/merchant/buy`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userToken}` },
        body: JSON.stringify({ characterId, itemSlug })
      });
      if (res.ok) { showToast('Item purchased!'); fetchCharacters(); }
      else { const err = await res.json(); showToast(err.error || 'Purchase failed'); }
    } catch (e) { showToast('Transaction failed'); }
  };

  return (
    <View className="flex-1 bg-medieval-paper pt-12 px-4 relative">
      <ToastNotification toast={toast} />
      <QuestModal
        modal={questModal}
        onClose={() => setQuestModal(null)}
        onAction={handleQuestAction}
      />
      <MerchantModal
        modal={merchantModal}
        onClose={() => setMerchantModal(null)}
        onBuy={handleBuy}
      />
      <GearModal
        modal={gearModal}
        onClose={() => setGearModal(null)}
        onUnequip={handleUnequip}
      />
      <EquipModal
        modal={equipModal}
        onClose={() => setEquipModal(null)}
        onEquip={handleEquip}
        inventory={characters.find(c => c.id === equipModal?.characterId)?.inventory || []}
      />
      <BattleModal
        modal={battleModal}
        onClose={() => { setBattleModal(null); fetchCharacters(); }}
      />


      <View className="flex-row justify-between items-center mb-6">
        <Text className="text-2xl font-bold text-medieval-wood">Your Heroes</Text>
        <Button title="Logout" onPress={signOut} color="#8b5a2b" />
      </View>

      {loading ? (
        <Text className="text-center text-medieval-stone mt-10">Loading realm...</Text>
      ) : characters.length === 0 ? (
        <CreateCharacterScreen onCreated={fetchCharacters} />
      ) : (
        <FlatList
          data={characters}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <CharacterView
              character={item}
              currentLocation={currentLocation}
              locations={locations}
              actionTimers={actionTimers}
              activeQuests={activeQuests}
              onMove={handleMove}
              onAction={handleAction}
              onTeleport={handleTeleport}
              onEquip={handleEquip}
              onOpenGear={(item: any) => setGearModal({ visible: true, item })}
              onOpenEquip={(slot: string) => setEquipModal({ visible: true, slot, characterId: item.id })}

              onUse={handleUseItem}
              onDrop={handleDrop}
              onOpenQuest={handleOpenQuest}
              onOpenMerchant={(cid: string) => openMerchant(cid)}
            />
          )}
          contentContainerStyle={{ paddingBottom: 20 }}
          refreshing={loading}
          onRefresh={fetchCharacters}
          ListFooterComponent={
            <TouchableOpacity
              onPress={() => navigation.navigate('CreateCharacter')}
              className="bg-medieval-stone p-3 rounded mt-4"
            >
              <Text className="text-white text-center font-bold">Create Another Hero</Text>
            </TouchableOpacity>
          }
        />
      )}
    </View>
  );
}

const MainStack = () => {
  const { userToken } = useAuth();
  const [dummy, setDummy] = useState(0); // Trigger re-render to fetch?

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {userToken == null ? (
          <Stack.Screen name="Login" component={LoginScreen} />
        ) : (
          <>
            <Stack.Screen name="Home" component={HomeScreen} />
            <Stack.Screen name="CreateCharacter">
              {(props) => <CreateCharacterScreen {...props} onCreated={() => setDummy(d => d + 1)} />}
            </Stack.Screen>
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <MainStack />
      <StatusBar style="auto" />
    </AuthProvider>
  );
}
