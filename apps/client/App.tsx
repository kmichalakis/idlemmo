
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { View, Text, ScrollView, SafeAreaView, TouchableOpacity, Modal, TextInput, Alert, RefreshControl, Button, FlatList } from 'react-native';
import { useState, useEffect, useCallback, useRef } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import LoginScreen from './src/screens/LoginScreen';
import CreateCharacterScreen from './src/screens/character/CreateCharacterScreen';
import "./global.css";

// Components
import { ToastNotification } from './src/components/shared/ToastNotification';
import AdminDashboard from './src/screens/admin/AdminDashboard';
import { CharacterView } from './src/components/character/CharacterView';
import { QuestModal } from './src/components/modals/QuestModal';
import { MerchantModal } from './src/components/modals/MerchantModal';
import { GearModal } from './src/components/modals/GearModal';
import { EquipModal } from './src/components/modals/EquipModal';
import { BattleModal } from './src/components/modals/BattleModal';
import { CraftingModal } from './src/components/modals/CraftingModal';
import { HomeModal } from './src/components/modals/HomeModal';
import { InnModal } from './src/components/modals/InnModal';
import { GameMap } from './src/components/map/GameMap';
import { FloatingWindow } from './src/components/ui/FloatingWindow';
import { InventoryView } from './src/components/character/InventoryView';
import { QuestsView } from './src/components/character/QuestsView';
import { SkillsView } from './src/components/character/SkillsView';
import { GearView } from './src/components/character/GearView';
import { StatsView } from './src/components/character/StatsView';
import { LogsView } from './src/components/character/LogsView';
import { JournalView } from './src/components/character/JournalView';
import { ActionButtons } from './src/components/game/ActionButtons';
import { DungeonView } from './src/components/dungeon/DungeonView';
import { ProgressBar } from './src/components/shared/ProgressBar';
import { getXpForNextLevel } from './src/utils/gameHelpers';

const Stack = createNativeStackNavigator();
const API_URL = 'http://localhost:3000';

function HomeScreen({ navigation }: any) {
  const { signOut, userToken } = useAuth();
  const [characters, setCharacters] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [locations, setLocations] = useState<any[]>([]);
  const [activeQuests, setActiveQuests] = useState<any[]>([]);
  const [allRecipes, setAllRecipes] = useState<any[]>([]);

  // Floating UI State
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [questsOpen, setQuestsOpen] = useState(false);
  const [skillsOpen, setSkillsOpen] = useState(false);
  const [journalOpen, setJournalOpen] = useState(false);
  const [logsOpen, setLogsOpen] = useState(false);
  const [gearOpen, setGearOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);

  // Active Character (Single Char focus for now)
  const activeCharacter = characters[0];

  const handleOpenCrafting = (characterId: string, skill: string) => {
    const char = characters.find(c => c.id === characterId);
    if (!char) return;
    const relevantRecipes = allRecipes.filter((r: any) => {
      if (r.skill !== skill) return false;
      const isDiscovered = char.recipes?.some((cr: any) => cr.recipeId === r.id && cr.isDiscovered);
      return !r.isSecret || isDiscovered;
    });
    setCraftingModal({ visible: true, skill, characterId, recipes: relevantRecipes });
  };

  // Computed State
  const [currentLocation, setCurrentLocation] = useState<any>(null);

  // UI State
  const [toast, setToast] = useState<{ visible: boolean, message: string } | null>(null);
  const toastTimer = useRef<any>(null);
  const [actionTimers, setActionTimers] = useState<{ [key: string]: number }>({});
  const [questModal, setQuestModal] = useState<{ visible: boolean, quest: any, characterId?: string, accepted?: boolean, completed?: boolean } | null>(null);
  const [merchantModal, setMerchantModal] = useState<{ visible: boolean, items: any[], characterId: string } | null>(null);
  const [gearModal, setGearModal] = useState<{ visible: boolean, item: any } | null>(null);
  const [equipModal, setEquipModal] = useState<{ visible: boolean, slot: string, characterId: string } | null>(null);
  const [battleModal, setBattleModal] = useState<{ visible: boolean, data: any } | null>(null);
  const [craftingModal, setCraftingModal] = useState<{ visible: boolean, skill: string, characterId: string, recipes: any[] } | null>(null);
  const [homeModal, setHomeModal] = useState<{ visible: boolean, home: any, characterId: string } | null>(null);
  const [innModal, setInnModal] = useState<{ visible: boolean, characterId: string } | null>(null);
  const [isMoving, setIsMoving] = useState(false); // To block actions during travel

  // ... (fetchHome logic)

  const handleHireWorker = async (type: string) => {
    if (!innModal) return;
    try {
      const res = await fetch(`${API_URL}/worker/hire`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userToken}` },
        body: JSON.stringify({ characterId: innModal.characterId, type })
      });
      const data = await res.json();
      if (res.ok) {
        showToast("Worker Hired!");
        fetchCharacters(); // Refresh to see worker in list
        // Don't close modal? Or maybe close.
      } else {
        showToast(data.error || "Hiring Failed");
      }
    } catch (e) { showToast("Network error"); }
  };

  const handleDismissWorker = async (workerId: string) => {
    try {
      const res = await fetch(`${API_URL}/worker/dismiss`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userToken}` },
        body: JSON.stringify({ workerId })
      });
      if (res.ok) {
        showToast("Worker Dismissed");
        fetchCharacters();
        // Update home modal if open?
        if (homeModal) {
          const updatedHome = await fetchHome(homeModal.characterId);
          if (updatedHome) setHomeModal({ ...homeModal, home: updatedHome });
        }
      }
    } catch (e) { console.error(e); }
  };

  const handleAssignWorker = async (workerId: string, locationId: string, jobType: string) => {
    try {
      const res = await fetch(`${API_URL}/worker/assign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userToken}` },
        body: JSON.stringify({ workerId, locationId, jobType })
      });
      const data = await res.json();
      if (res.ok) {
        showToast("Worker Assigned!");
        fetchCharacters();
      } else {
        showToast(data.error || "Assignment Failed");
      }
    } catch (e) { showToast("Network error"); }
  };

  const handleCollectWorker = async (workerId: string) => {
    try {
      const res = await fetch(`${API_URL}/worker/collect`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userToken}` },
        body: JSON.stringify({ workerId })
      });
      const data = await res.json();
      if (res.ok) {
        showToast(`Your worker collected: ${data.item}`);
        fetchCharacters();
      } else {
        Alert.alert("Collection Failed", data.error);
      }
    } catch (e) { Alert.alert("Error", "Network error"); }
  };

  const handleRecallWorker = async (workerId: string) => {
    try {
      const res = await fetch(`${API_URL}/worker/recall`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userToken}` },
        body: JSON.stringify({ workerId })
      });
      if (res.ok) {
        showToast("Worker Recalled");
        fetchCharacters();
        if (homeModal) {
          const updatedHome = await fetchHome(homeModal.characterId);
          if (updatedHome) setHomeModal({ ...homeModal, home: updatedHome });
        }
      }
    } catch (e) { console.error(e); }
  };

  const fetchHome = async (characterId: string) => {
    try {
      const res = await fetch(`${API_URL}/home?characterId=${characterId}`, { headers: { 'Authorization': `Bearer ${userToken}` } });
      if (res.ok) {
        const home = await res.json();
        return home;
      }
    } catch (e) { console.error(e); }
    return null;
  };

  const handleBuildHome = async (characterId: string) => {
    try {
      const res = await fetch(`${API_URL}/home/create`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userToken}` },
        body: JSON.stringify({ characterId })
      });
      if (res.ok) {
        showToast('Home Created!');
        fetchCharacters();
        fetchLocations();
      } else {
        const err = await res.json();
        showToast(err.error || 'Failed to build home');
      }
    } catch (e) { showToast('Network error'); }
  };

  const handleEnterHome = async (characterId: string) => {
    const home = await fetchHome(characterId);
    if (home) {
      setHomeModal({ visible: true, home, characterId });
    } else {
      showToast('Home not found');
    }
  };

  const handleBuildFurniture = async (itemSlug: string) => {
    if (!homeModal) return;
    try {
      const res = await fetch(`${API_URL}/home/build`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userToken}` },
        body: JSON.stringify({ characterId: homeModal.characterId, itemSlug })
      });
      if (res.ok) {
        const updatedHome = await res.json();
        setHomeModal(prev => prev ? { ...prev, home: updatedHome } : null);
        showToast('Furniture Placed!');
        fetchCharacters(); // Update inventory
      } else {
        const err = await res.json();
        showToast(err.error || 'Failed to build');
      }
    } catch (e) { showToast('Network error'); }
  };

  const handleRemoveFurniture = async (furnitureId: string) => {
    if (!homeModal) return;
    try {
      const res = await fetch(`${API_URL}/home/remove`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userToken}` },
        body: JSON.stringify({ characterId: homeModal.characterId, furnitureId })
      });
      if (res.ok) {
        const updatedHome = await res.json();
        setHomeModal(prev => prev ? { ...prev, home: updatedHome } : null);
        showToast('Furniture Removed!');
        fetchCharacters(); // Update inventory
      } else {
        const err = await res.json();
        showToast(err.error || 'Failed to remove');
      }
    } catch (e) { showToast('Network error'); }
  };

  const handleUpgradeHome = async () => {
    if (!homeModal) return;
    try {
      const res = await fetch(`${API_URL}/home/upgrade`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userToken}` },
        body: JSON.stringify({ characterId: homeModal.characterId })
      });
      if (res.ok) {
        showToast('Upgrade started!');
        const updatedHome = await fetchHome(homeModal.characterId);
        setHomeModal(prev => prev ? { ...prev, home: updatedHome } : null);
        fetchCharacters();
      } else {
        const err = await res.json();
        showToast(err.error || 'Upgrade failed');
      }
    } catch (e) { showToast('Network error'); }
  };

  const handleFinishUpgrade = async () => {
    if (!homeModal) return;
    try {
      const res = await fetch(`${API_URL}/home/finish-upgrade`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userToken}` },
        body: JSON.stringify({ characterId: homeModal.characterId })
      });
      if (res.ok) {
        showToast('Home Upgraded!');
        const updatedHome = await fetchHome(homeModal.characterId);
        setHomeModal(prev => prev ? { ...prev, home: updatedHome } : null);
      } else {
        const err = await res.json();
        showToast(err.error || 'Upgrade not done yet');
      }
    } catch (e) { showToast('Network error'); }
  };
  const showToast = (message: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ visible: true, message });
    toastTimer.current = setTimeout(() => {
      setToast(null);
      toastTimer.current = null;
    }, 6000);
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

  const fetchRecipes = async () => {
    try {
      const res = await fetch(`${API_URL}/crafting/recipes`, { headers: { 'Authorization': `Bearer ${userToken}` } });
      if (res.ok) setAllRecipes(await res.json());
    } catch (e) { console.error(e); }
  };

  useFocusEffect(useCallback(() => { fetchCharacters(); fetchLocations(); fetchRecipes(); }, []));

  const handleDiscover = async (characterId: string, locationId: string) => {
    try {
      const res = await fetch(`${API_URL}/game/discover`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userToken}` },
        body: JSON.stringify({ characterId, locationId })
      });
      if (res.ok) {
        showToast("New Location Discovered!");
        fetchCharacters();
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    // Prevent discovery while moving
    if (isMoving) return;

    if (characters.length > 0 && locations.length > 0) {
      const char = characters[0];
      console.log('Active Map:', char.mapId);
      console.log('Locations Count:', locations.length);
      const dungeon = locations.find((l: any) => l.type === 'dungeon');
      console.log('Dungeon Location Found:', dungeon);

      // Find location within proximity (e.g., 0.2 units)
      const loc = locations.find((l: any) => {
        if (l.mapId !== (char.mapId || 'world_map')) return false;
        const dx = l.x - char.x;
        const dy = l.y - char.y;
        return Math.sqrt(dx * dx + dy * dy) <= 0.2;
      });

      if (loc) {
        // Check discovery
        if (!char.visitedLocationIds?.includes(loc.id)) {
          handleDiscover(char.id, loc.id);
        }
        setCurrentLocation(loc); // Auto-open when close
      } else {
        // Did we move away? User wants manual close.
        // setCurrentLocation(null); 
      }
    }
  }, [characters, locations, isMoving]);

  const handleEnterDungeon = async (characterId: string, locationId: string) => {
    try {
      const res = await fetch(`${API_URL}/game/dungeon/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userToken}` },
        body: JSON.stringify({ characterId, locationId })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      showToast(data.message);
      fetchCharacters();
    } catch (e: any) {
      showToast(e.message);
    }
  };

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
        const { item, quantity, xp, skill, additionalDrops } = data.rewards;
        const itemName = item ? item.replace('_', ' ') : 'Item';

        let msg = `+${quantity} ${itemName}`;
        if (additionalDrops && additionalDrops.length > 0) {
          additionalDrops.forEach((d: any) => msg += `, +${d.quantity} ${d.name}`);
        }
        msg += `, +${xp} ${skill} XP`;

        showToast(msg);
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

  const handleDrop = async (characterId: string, itemId: string, amount: number) => {
    try {
      const res = await fetch(`${API_URL}/inventory/drop`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userToken}` },
        body: JSON.stringify({ characterId, itemId, amount })
      });
      if (res.ok) {
        const data = await res.json();
        showToast(data.message || 'Item Dropped');
        fetchCharacters();
      } else {
        const err = await res.json();
        showToast(err.error || 'Failed to drop item');
      }
    } catch (e) { showToast('Network error'); }
  };

  const handleMove = async (characterId: string, x: number, y: number) => {
    const activeChar = characters.find(c => c.id === characterId) || characters[0];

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
    }

    // Normal Move
    try {
      // Calculate Travel Time to block actions
      let speed = activeChar.movementSpeed || 1.0;
      if (activeChar.mapId === 'town') speed *= 3.0;
      const dx = Math.abs(activeChar.x - x);
      const dy = Math.abs(activeChar.y - y);
      const distGrid = Math.sqrt(dx * dx + dy * dy);
      // Convert Grid Distance to Percentage (Scale = 5)
      const distPct = distGrid * 5;

      // Map Size 3600
      const distPx = (distPct / 100) * 3600;
      // Speed: 50 px/sec * SpeedFactor
      const speedPx = speed * 50;

      const duration = (distPx / speedPx) * 1000;

      if (duration > 500) { // Only block if significant move
        setIsMoving(true);
        // Auto-clear moving status after arrival
        setTimeout(() => setIsMoving(false), duration);
      }

      const res = await fetch(`${API_URL}/game/move`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userToken}` },
        body: JSON.stringify({ characterId: activeChar.id, x, y })
      });
      if (res.ok) fetchCharacters();
      else showToast('Cannot move there.');
    } catch (e) { showToast('Network error'); }
  };

  const handleEquip = async (characterId: string, itemId: string) => {
    try {
      const res = await fetch(`${API_URL}/inventory/equip`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userToken}` },
        body: JSON.stringify({ characterId, itemId })
      });
      if (res.ok) { showToast('Equipped!'); fetchCharacters(); }
      else { const err = await res.json(); showToast(err.error || 'Failed to equip'); }
    } catch (e) { showToast('Network error'); }
  };

  const handleUnequip = async (characterId: string, itemId: string) => {
    try {
      const res = await fetch(`${API_URL}/inventory/unequip`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userToken}` },
        body: JSON.stringify({ characterId, itemId })
      });
      if (res.ok) { showToast('Unequipped!'); fetchCharacters(); }
      else { const err = await res.json(); showToast(err.error || 'Failed to unequip'); }
    } catch (e) { showToast('Network error'); }
  };

  const handleTeleport = async (characterId: string, mapId?: string, x?: number, y?: number) => {
    try {
      const body: any = { characterId };
      if (mapId) body.mapId = mapId;
      if (x !== undefined && y !== undefined) {
        body.x = x;
        body.y = y;
      }

      const res = await fetch(`${API_URL}/game/teleport`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userToken}` },
        body: JSON.stringify(body)
      });

      if (res.ok) {
        fetchCharacters();
        fetchLocations();
      }
      else {
        const err = await res.json();
        showToast(err.error || 'Teleport failed');
      }
    } catch (e) { showToast('Network error'); }
  };

  const handleOpenQuest = async (characterId: string, questSlug?: string) => {
    try {
      // Fetch quests for this char? Or active quests?
      // Need a way to fetch a specific quest by slug or fallback
      const res = await fetch(`${API_URL}/quests?characterId=${characterId}`, { headers: { 'Authorization': `Bearer ${userToken}` } }); // Get all available/active
      if (!res.ok) return;
      const quests = await res.json();

      let quest;
      if (questSlug) {
        quest = quests.find((q: any) => q.slug === questSlug);
      } else {
        // Fallback or default behavior (maybe Smith Request for town?)
        // Or just pick first relevant one?
        quest = quests.find((q: any) => q.slug === 'smith_request');
      }

      if (quest) {
        const prog = quest.characterQuests?.[0];
        setQuestModal({
          visible: true,
          quest: { ...quest },
          characterId,
          accepted: !!prog,
          completed: !!prog?.isCompleted
        });
      }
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

  const handleCraftStart = async (recipeSlug: string, quantity: number) => {
    try {
      const characterId = characters[0]?.id;
      const res = await fetch(`${API_URL}/crafting/start`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userToken}` },
        body: JSON.stringify({ characterId, recipeSlug, quantity })
      });
      if (res.ok) { showToast('Crafting started!'); fetchCharacters(); } // Re-fetch to get active state
      else { const err = await res.json(); showToast(err.error || 'Failed to start craft'); }
    } catch (e) { showToast('Network error'); }
  };

  const handleCraftCancel = async () => {
    try {
      const characterId = characters[0]?.id;
      const res = await fetch(`${API_URL}/crafting/cancel`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userToken}` },
        body: JSON.stringify({ characterId })
      });
      if (res.ok) { showToast('Crafting canceled'); fetchCharacters(); }
      else { const err = await res.json(); showToast(err.error || 'Failed to cancel'); }
    } catch (e) { showToast('Network error'); }
  };

  const handleCraftCollect = async () => {
    try {
      const characterId = characters[0]?.id;
      const res = await fetch(`${API_URL}/crafting/collect`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userToken}` },
        body: JSON.stringify({ characterId })
      });
      if (res.ok) {
        const data = await res.json();
        showToast(`Collected: ${data.result.qty}x ${data.result.item}`);
        fetchCharacters();
      }
      else { const err = await res.json(); showToast(err.error || 'Failed to collect'); }
    } catch (e) { showToast('Network error'); }
  };

  if (loading) {
    return <View className="flex-1 items-center justify-center bg-medieval-paper"><Text className="text-medieval-wood">Loading Realm...</Text></View>;
  }

  if (characters.length === 0) {
    return <CreateCharacterScreen onCreated={fetchCharacters} />;
  }

  const activeChar = characters[0];

  return (
    <View className="flex-1 bg-black relative">
      <ToastNotification toast={toast} />

      {/* Existing Modals */}
      <QuestModal modal={questModal} onClose={() => setQuestModal(null)} onAction={handleQuestAction} />
      <MerchantModal modal={merchantModal} onClose={() => setMerchantModal(null)} onBuy={handleBuy} />
      <GearModal modal={gearModal} onClose={() => setGearModal(null)} onUnequip={handleUnequip} />
      <EquipModal modal={equipModal} onClose={() => setEquipModal(null)} onEquip={handleEquip} inventory={activeChar?.inventory || []} />
      <BattleModal modal={battleModal} onClose={() => { setBattleModal(null); fetchCharacters(); }} />
      <CraftingModal
        visible={!!craftingModal?.visible}
        onClose={() => setCraftingModal(null)}
        skill={craftingModal?.skill || ''}
        recipes={craftingModal?.recipes || []}
        activeCraft={characters.find(c => c.id === craftingModal?.characterId)?.activeCrafting}
        inventory={characters.find(c => c.id === craftingModal?.characterId)?.inventory || []}
        stationLevel={(() => {
          const char = characters.find(c => c.id === craftingModal?.characterId);
          if (!char) return 1;
          const loc = locations.find(l => l.mapId === char.mapId && l.x === char.x && l.y === char.y);
          return loc?.level || 1;
        })()}
        characterLevel={(() => {
          const char = characters.find(c => c.id === craftingModal?.characterId);
          const skill = char?.skills.find((s: any) => s.type === craftingModal?.skill);
          return skill?.level || 1;
        })()}
        onStart={handleCraftStart} onCancel={handleCraftCancel} onCollect={handleCraftCollect}
      />
      <HomeModal
        visible={!!homeModal?.visible}
        onClose={() => setHomeModal(null)}
        home={homeModal?.home}
        inventory={activeChar?.inventory || []}
        onBuildFurniture={(slug) => handleBuildFurniture(slug)}
        onRemoveFurniture={(id) => handleRemoveFurniture(id)}
        onDismissWorker={(workerId) => handleDismissWorker(workerId)}
        onRecallWorker={handleRecallWorker}
        onUpgradeHome={handleUpgradeHome}
        onFinishUpgrade={handleFinishUpgrade}
      />
      <InnModal visible={!!innModal} onClose={() => setInnModal(null)} onHire={handleHireWorker} />

      {/* Map Layer */}
      {/* Main Game View */}
      {activeChar?.activeDungeon ? (
        <DungeonView
          dungeon={activeChar.activeDungeon}
          character={activeChar}
          onMove={async (x, y) => {
            try {
              const res = await fetch(`${API_URL}/game/dungeon/move`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userToken}` },
                body: JSON.stringify({ characterId: activeChar.id, x, y })
              });
              const data = await res.json();
              if (!res.ok) throw new Error(data.error);
              if (data.message) showToast(data.message);
              fetchCharacters();
            } catch (e: any) {
              showToast(e.message || "Move blocked");
            }
          }}
          onExit={async () => {
            // Manual exit if at door? For now handled by move?
            // No, explicit exit call usually.
            try {
              const res = await fetch(`${API_URL}/game/dungeon/exit`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userToken}` },
                body: JSON.stringify({ characterId: activeChar.id })
              });
              const data = await res.json();
              if (!res.ok) throw new Error(data.error);
              showToast("Exited Dungeon!");
              fetchCharacters();
            } catch (e: any) {
              showToast(e.message);
            }
          }}
          onFlee={async () => {
            try {
              const res = await fetch(`${API_URL}/game/dungeon/flee`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userToken}` },
                body: JSON.stringify({ characterId: activeChar.id })
              });
              const data = await res.json();
              if (!res.ok) throw new Error(data.error);
              showToast(data.message || "Fled!");
              fetchCharacters();
            } catch (e: any) {
              showToast(e.message);
            }
          }}
        />
      ) : (activeChar && (
        <GameMap
          locations={locations}
          character={activeChar}
          onMove={(x, y) => handleMove(activeChar.id, x, y)}
          onInvalidMove={(msg) => showToast(msg)}
          onSelectLocation={(loc) => {
            // Only allow viewing if visited
            if (activeChar.visitedLocationIds?.includes(loc.id)) {
              setCurrentLocation(loc);
            } else {
              showToast("You haven't visited this location yet.");
            }
          }}
        />
      ))}

      {/* Floating UI Layer */}
      <SafeAreaView className="absolute inset-0" pointerEvents="box-none" style={{ zIndex: 50 }}>

        {/* Top Bar */}
        <View className="flex-row justify-between items-start p-4" pointerEvents="box-none">
          {/* Character Widget */}
          {activeChar && (
            <View className="bg-medieval-paper p-2 rounded border-2 border-medieval-wood shadow shadow-black" pointerEvents="auto">
              <Text className="font-bold text-medieval-wood text-lg">{activeChar.name}</Text>
              <Text className="text-xs text-medieval-stone italic">Lvl {activeChar.level}</Text>
              <View className="w-24 mt-1">
                <ProgressBar current={activeChar.experience} max={getXpForNextLevel(activeChar.level)} label="" height="h-2" />
              </View>
              <Text className="text-xs font-bold text-yellow-700 mt-1">Gold: {activeChar.gold}</Text>
            </View>
          )}

          {/* Menu Icons */}
          <View className="flex-col gap-2" pointerEvents="auto">
            <TouchableOpacity onPress={() => setInventoryOpen(!inventoryOpen)} className="bg-medieval-wood w-10 h-10 items-center justify-center rounded border border-white shadow">
              <Text className="text-white font-bold text-[10px]">INV</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setQuestsOpen(!questsOpen)} className="bg-medieval-wood w-10 h-10 items-center justify-center rounded border border-white shadow">
              <Text className="text-white font-bold text-[10px]">QST</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setSkillsOpen(!skillsOpen)} className="bg-medieval-wood w-10 h-10 items-center justify-center rounded border border-white shadow">
              <Text className="text-white font-bold text-[10px]">SKL</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setLogsOpen(!logsOpen)} className="bg-medieval-wood w-10 h-10 items-center justify-center rounded border border-white shadow">
              <Text className="text-white font-bold text-[10px]">LOG</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={signOut} className="bg-red-800 w-10 h-10 items-center justify-center rounded border border-white shadow mt-2">
              <Text className="text-white font-bold text-xs">X</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Bottom Actions */}
        <View className="flex-1 justify-end items-center pb-8" pointerEvents="box-none">
          {activeChar && currentLocation && !activeChar.activeDungeon && (
            <FloatingWindow
              className="w-[95%] max-w-md pointer-events-auto max-h-[60%]"
              title={currentLocation.name}
              onClose={() => setCurrentLocation(null)}
            >
              <ScrollView nestedScrollEnabled>
                <Text className="text-xs text-medieval-stone italic mb-2 text-center">{currentLocation.description}</Text>

                {/* Distance Check for Actions */}
                {(() => {
                  if (isMoving) {
                    return (
                      <View className="p-4 items-center">
                        <Text className="text-yellow-500 font-bold text-center">
                          Travel in progress...
                        </Text>
                      </View>
                    );
                  }

                  const dx = currentLocation.x - activeChar.x;
                  const dy = currentLocation.y - activeChar.y;
                  const dist = Math.sqrt(dx * dx + dy * dy);
                  const isClose = dist <= 0.2;

                  if (!isClose) {
                    return (
                      <View className="p-4 items-center">
                        <Text className="text-medieval-stone font-bold text-center">
                          Too far to interact. Move closer.
                        </Text>
                      </View>
                    );
                  }

                  return (
                    <ActionButtons
                      character={activeChar}
                      currentLocation={currentLocation}
                      actionTimers={actionTimers}
                      onAction={handleAction}
                      onTeleport={handleTeleport}
                      onOpenQuest={handleOpenQuest}
                      onOpenMerchant={(cid: string) => openMerchant(cid)}
                      onOpenCrafting={(cid: string, skill: string) => handleOpenCrafting(cid, skill)}
                      onBuildHome={handleBuildHome}
                      onEnterHome={handleEnterHome}
                      onHireOpen={() => setInnModal({ visible: true, characterId: activeChar.id })}
                      onAssignWorker={handleAssignWorker}
                      onCollectWorker={handleCollectWorker}
                      onRecallWorker={handleRecallWorker}
                      onEnterDungeon={handleEnterDungeon}
                    />
                  );
                })()}
              </ScrollView>
            </FloatingWindow>
          )}
        </View>

      </SafeAreaView>

      {/* Floating Windows (Content) */}
      {inventoryOpen && activeChar && (
        <FloatingWindow title="Inventory" onClose={() => setInventoryOpen(false)} style={{ position: 'absolute', top: '15%', left: '5%', right: '5%', bottom: '15%' }}>
          <InventoryView
            inventory={activeChar.inventory}
            onEquip={handleEquip}
            onUse={handleUseItem}
            onDrop={handleDrop}
          />
        </FloatingWindow>
      )}

      {questsOpen && activeChar && (
        <FloatingWindow title="Quests" onClose={() => setQuestsOpen(false)} style={{ position: 'absolute', top: '15%', left: '5%', right: '5%', bottom: '15%' }}>
          <QuestsView
            quests={activeQuests}
            inventory={activeChar.inventory}
            onTeleport={(x, y) => { handleTeleport(activeChar.id, undefined, x, y); setQuestsOpen(false); }}
          />
        </FloatingWindow>
      )}

      {skillsOpen && activeChar && (
        <FloatingWindow title="Skills" onClose={() => setSkillsOpen(false)} style={{ position: 'absolute', top: '15%', left: '5%', right: '5%', bottom: '15%' }}>
          <SkillsView
            skills={activeChar.skills}
            inventory={activeChar.inventory}
            buffs={activeChar.buffs}
            character={activeChar}
          />
        </FloatingWindow>
      )}

      {logsOpen && activeChar && (
        <FloatingWindow title="Adventure Log" onClose={() => setLogsOpen(false)} style={{ position: 'absolute', top: '20%', left: '10%', right: '10%', bottom: '20%' }}>
          <LogsView logs={activeChar.logs} />
        </FloatingWindow>
      )}

    </View>
  );
}

const MainStack = () => {
  const { userToken, user } = useAuth();
  const [dummy, setDummy] = useState(0);

  if (userToken && user?.role === 'ADMIN') {
    return (
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#111827' } }}>
          <Stack.Screen name="AdminDashboard" component={AdminDashboard} />
        </Stack.Navigator>
      </NavigationContainer>
    );
  }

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
      <View className="flex-1 bg-medieval-paper">
        <StatusBar style="dark" />
        <MainStack />
      </View>
    </AuthProvider>
  );
}
