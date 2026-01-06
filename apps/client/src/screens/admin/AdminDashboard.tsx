import React, { useState, useEffect } from 'react';
import { LocationManager } from './LocationManager';
import { View, Text, ScrollView, TouchableOpacity, TextInput, FlatList, Alert, Modal } from 'react-native';
import { useAuth } from '../../context/AuthContext';

const API_URL = 'http://localhost:3000';

export default function AdminDashboard() {
    const { signOut, userToken } = useAuth();
    const [activeTab, setActiveTab] = useState<'items' | 'types' | 'map' | 'skills' | 'enemies' | 'npcs' | 'recipes' | 'quests' | 'shops' | 'workers' | 'maps'>('types');

    return (
        <View className="flex-1 bg-gray-900 pt-10">
            <View className="flex-row justify-between items-center px-4 pb-4 border-b border-gray-700 bg-gray-800">
                <Text className="text-white text-xl font-bold">Admin Dashboard</Text>
                <TouchableOpacity onPress={signOut} className="bg-red-600 px-3 py-1 rounded">
                    <Text className="text-white">Logout</Text>
                </TouchableOpacity>
            </View>

            <View className="flex-row bg-gray-800">
                <TabButton title="Item Types" active={activeTab === 'types'} onPress={() => setActiveTab('types')} />
                <TabButton title="Items" active={activeTab === 'items'} onPress={() => setActiveTab('items')} />
                <TabButton title="Map" active={activeTab === 'map'} onPress={() => setActiveTab('map')} />
                <TabButton title="Skills" active={activeTab === 'skills'} onPress={() => setActiveTab('skills') as any} />
                <TabButton title="Enemies" active={activeTab === 'enemies'} onPress={() => setActiveTab('enemies') as any} />
                <TabButton title="NPCs" active={activeTab === 'npcs'} onPress={() => setActiveTab('npcs') as any} />
                <TabButton title="Recipes" active={activeTab === 'recipes'} onPress={() => setActiveTab('recipes') as any} />
                <TabButton title="Shops" active={activeTab === 'shops'} onPress={() => setActiveTab('shops')} />
                <TabButton title="Quests" active={activeTab === 'quests'} onPress={() => setActiveTab('quests') as any} />
                <TabButton title="Workers" active={activeTab === 'workers'} onPress={() => setActiveTab('workers') as any} />
                <TabButton title="Maps" active={activeTab === 'maps'} onPress={() => setActiveTab('maps') as any} />
            </View>

            <View className="flex-1 p-4">
                {activeTab === 'types' && <ItemTypeManager userToken={userToken} />}
                {activeTab === 'items' && <ItemManager userToken={userToken} />}
                {activeTab === 'map' && <LocationManager />}
                {activeTab === 'skills' && <SkillManager userToken={userToken} />}
                {activeTab === 'enemies' && <EnemyManager userToken={userToken} />}
                {activeTab === 'npcs' && <NpcManager userToken={userToken} />}
                {activeTab === 'recipes' && <RecipeManager userToken={userToken} />}
                {activeTab === 'shops' && <ShopManager userToken={userToken} />}
                {activeTab === 'quests' && <QuestManager userToken={userToken} />}
                {activeTab === 'workers' && <WorkerManager userToken={userToken} />}
                {activeTab === 'maps' && <MapManager userToken={userToken} />}
            </View>
        </View>
    );
}

const TabButton = ({ title, active, onPress }: any) => (
    <TouchableOpacity onPress={onPress} className={`flex-1 p-3 items-center ${active ? 'border-b-2 border-blue-500 bg-gray-700' : ''}`}>
        <Text className={`font-bold ${active ? 'text-blue-400' : 'text-gray-400'}`}>{title}</Text>
    </TouchableOpacity>
);

// --- ITEM TYPE MANAGER ---

const ItemTypeManager = ({ userToken }: any) => {
    const [types, setTypes] = useState<any[]>([]);
    const [slug, setSlug] = useState('');
    const [name, setName] = useState('');
    const [parentSlug, setParentSlug] = useState('');
    const [editingId, setEditingId] = useState<string | null>(null);

    const fetchTypes = async () => {
        try {
            const res = await fetch(`${API_URL}/admin/types`, { headers: { Authorization: `Bearer ${userToken}` } });
            if (res.ok) setTypes(await res.json());
        } catch (e) { console.error(e); }
    };

    useEffect(() => { fetchTypes(); }, []);

    const handleSave = async () => {
        try {
            const url = editingId ? `${API_URL}/admin/types/${editingId}` : `${API_URL}/admin/types`;
            const method = editingId ? 'PUT' : 'POST';
            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userToken}` },
                body: JSON.stringify({ slug, name, parentTypeSlug: parentSlug || null })
            });
            if (res.ok) {
                setSlug(''); setName(''); setParentSlug(''); setEditingId(null);
                fetchTypes();
            } else {
                Alert.alert("Error", "Failed to save");
            }
        } catch (e) { Alert.alert("Error", "Network error"); }
    };

    const handleEdit = (item: any) => {
        setSlug(item.slug);
        setName(item.name);
        setParentSlug(item.parentTypeSlug || '');
        setEditingId(item.slug);
    };

    const handleDelete = async (id: string) => {
        if (['resource', 'equipment', 'consumable', 'currency', 'quest_item'].includes(id)) {
            return Alert.alert("Restricted", "Cannot delete base types.");
        }

        Alert.alert("Confirm", `Delete ${id}?`, [
            { text: "Cancel", style: "cancel" },
            {
                text: "Delete", style: "destructive", onPress: async () => {
                    try {
                        const res = await fetch(`${API_URL}/admin/types/${id}`, {
                            method: 'DELETE',
                            headers: { Authorization: `Bearer ${userToken}` }
                        });
                        if (res.ok) fetchTypes();
                        else {
                            const err = await res.json();
                            Alert.alert("Error", err.error || "Failed to delete");
                        }
                    } catch (e) { Alert.alert("Error", "Network error"); }
                }
            }
        ]);
    };

    return (
        <View className="flex-1">
            <View className="bg-gray-800 p-4 rounded mb-4">
                <Text className="text-white font-bold mb-2">{editingId ? 'Edit Type' : 'New Type'}</Text>
                <TextInput className="bg-gray-700 text-white p-2 rounded mb-2" placeholder="Slug (ID)" placeholderTextColor="#666" value={slug} onChangeText={setSlug} editable={!editingId} />
                <TextInput className="bg-gray-700 text-white p-2 rounded mb-2" placeholder="Name" placeholderTextColor="#666" value={name} onChangeText={setName} />
                <TextInput className="bg-gray-700 text-white p-2 rounded mb-2" placeholder="Parent Type Slug (Optional)" placeholderTextColor="#666" value={parentSlug} onChangeText={setParentSlug} />

                <View className="flex-row flex-wrap gap-2 mb-2">
                    <Text className="text-gray-400 text-xs w-full">Quick Select Parent:</Text>
                    {types.filter(t => !t.parentTypeSlug).map(t => (
                        <TouchableOpacity key={t.slug} onPress={() => setParentSlug(t.slug)} className={`px-2 py-1 rounded border ${parentSlug === t.slug ? 'bg-blue-600 border-blue-400' : 'bg-gray-700 border-gray-600'}`}>
                            <Text className="text-xs text-white">{t.name}</Text>
                        </TouchableOpacity>
                    ))}
                </View>

                <TouchableOpacity onPress={handleSave} className="bg-blue-600 p-2 rounded items-center"><Text className="text-white font-bold">Save</Text></TouchableOpacity>
                {editingId && <TouchableOpacity onPress={() => { setEditingId(null); setSlug(''); setName(''); setParentSlug(''); }} className="mt-2 items-center"><Text className="text-gray-400">Cancel</Text></TouchableOpacity>}
            </View>

            <FlatList
                data={types}
                keyExtractor={(item) => item.slug}
                renderItem={({ item }) => (
                    <View className="bg-gray-800 p-3 rounded mb-2 flex-row justify-between items-center">
                        <View>
                            <Text className="text-white font-bold">{item.name}</Text>
                            <Text className="text-gray-500 text-xs">{item.slug}</Text>
                            {item.parent && <Text className="text-blue-400 text-xs">Parent: {item.parent.name} ({item.parent.slug})</Text>}
                        </View>
                        <View className="flex-row gap-2">
                            <TouchableOpacity onPress={() => handleEdit(item)} className="bg-gray-700 px-3 py-1 rounded">
                                <Text className="text-blue-400">Edit</Text>
                            </TouchableOpacity>
                            {!['resource', 'equipment', 'consumable', 'currency', 'quest_item'].includes(item.slug) && (
                                <TouchableOpacity onPress={() => handleDelete(item.slug)} className="bg-red-700 px-3 py-1 rounded">
                                    <Text className="text-white">Del</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    </View>
                )}
            />
        </View>
    );
};

// --- ITEM MANAGER ---

const STATIC_STATS = [
    { slug: 'attack', name: 'Attack' },
    { slug: 'defense', name: 'Defense' },
    { slug: 'maxHp', name: 'Max HP' },
    { slug: 'speed', name: 'Speed' },
    { slug: 'luck', name: 'Luck' },
    { slug: 'dungeonCapacity', name: 'Dgn Capacity' },
    { slug: 'dungeonEndurance', name: 'Dgn Endurance' },
    { slug: 'dungeonSpirit', name: 'Dgn Spirit' },
    { slug: 'dungeonRecall', name: 'Dgn Recall' }
];

const ItemManager = ({ userToken }: any) => {
    const [items, setItems] = useState<any[]>([]);
    const [types, setTypes] = useState<any[]>([]);
    const [skills, setSkills] = useState<any[]>([]);
    const [pickerVisible, setPickerVisible] = useState(false);
    const [skillPickerVisible, setSkillPickerVisible] = useState(false);

    // Form State
    const [form, setForm] = useState({
        slug: '', name: '', typeSlug: '', price: '', slot: '',
        modifiers: [] as { skillSlug: string, value: string }[]
    });
    const [editingId, setEditingId] = useState<string | null>(null);

    const fetchData = async () => {
        try {
            const [typesRes, itemsRes, skillsRes] = await Promise.all([
                fetch(`${API_URL}/admin/types`, { headers: { Authorization: `Bearer ${userToken}` } }),
                fetch(`${API_URL}/admin/items`, { headers: { Authorization: `Bearer ${userToken}` } }),
                fetch(`${API_URL}/admin/skills`, { headers: { Authorization: `Bearer ${userToken}` } })
            ]);
            if (typesRes.ok) setTypes(await typesRes.json());
            if (itemsRes.ok) setItems(await itemsRes.json());
            if (skillsRes.ok) setSkills(await skillsRes.json());
        } catch (e) { console.error(e); }
    };

    useEffect(() => { fetchData(); }, []);

    const handleSave = async () => {
        try {
            // Convert modifiers back to JSON
            const statsJSON: any = {};
            form.modifiers.forEach(m => {
                statsJSON[m.skillSlug] = parseInt(m.value) || 0;
            });

            const payload = {
                ...form,
                stats: statsJSON,
                price: parseInt(form.price) || 0
            };

            const url = editingId ? `${API_URL}/admin/items/${editingId}` : `${API_URL}/admin/items`;
            const method = editingId ? 'PUT' : 'POST';

            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userToken}` },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                setForm({ slug: '', name: '', typeSlug: '', price: '', slot: '', modifiers: [] });
                setEditingId(null);
                fetchData();
            } else {
                const err = await res.json();
                Alert.alert("Error", err.error || "Failed");
            }
        } catch (e) { Alert.alert("Error", "Network error"); }
    };

    const handleEdit = (item: any) => {
        const modifiers = [];
        if (item.stats) {
            for (const [key, val] of Object.entries(item.stats)) {
                modifiers.push({ skillSlug: key, value: String(val) });
            }
        }
        setForm({
            slug: item.slug,
            name: item.name,
            typeSlug: item.typeSlug,
            price: String(item.price),
            slot: item.slot || '',
            modifiers
        });
        setEditingId(item.id);
    };

    return (
        <View className="flex-1">
            <FlatList
                data={items}
                keyExtractor={(item) => item.id}
                ListHeaderComponent={
                    <View className="bg-gray-800 p-4 rounded mb-4">
                        <Text className="text-white font-bold mb-2">{editingId ? 'Edit Item' : 'New Item'}</Text>
                        <TextInput className="bg-gray-700 text-white p-2 rounded mb-2" placeholder="Slug (ID)" placeholderTextColor="#666" value={form.slug} onChangeText={t => setForm({ ...form, slug: t })} editable={!editingId} />
                        <TextInput className="bg-gray-700 text-white p-2 rounded mb-2" placeholder="Name" placeholderTextColor="#666" value={form.name} onChangeText={t => setForm({ ...form, name: t })} />

                        <TouchableOpacity onPress={() => setPickerVisible(true)} className="bg-gray-700 p-3 rounded mb-2 border border-gray-600">
                            <Text className={form.typeSlug ? "text-white" : "text-gray-400"}>
                                {form.typeSlug ? types.find(t => t.slug === form.typeSlug)?.name || form.typeSlug : "Select Item Type"}
                            </Text>
                        </TouchableOpacity>

                        <TextInput className="bg-gray-700 text-white p-2 rounded mb-2" placeholder="Price" placeholderTextColor="#666" value={form.price} onChangeText={t => setForm({ ...form, price: t })} keyboardType="numeric" />
                        <TextInput className="bg-gray-700 text-white p-2 rounded mb-2" placeholder="Slot (e.g. tool, head)" placeholderTextColor="#666" value={form.slot} onChangeText={t => setForm({ ...form, slot: t })} />


                        <Text className="text-gray-400 text-xs mb-1 font-bold">Modifiers (Stats)</Text>
                        <View className="bg-gray-700 p-2 rounded mb-2">
                            {form.modifiers.map((mod, i) => (
                                <View key={i} className="flex-row items-center mb-1">
                                    <Text className="text-white text-xs flex-1">{mod.skillSlug}</Text>
                                    <TextInput className="bg-gray-600 text-white p-1 rounded w-16 text-xs" placeholder="Val" value={mod.value} onChangeText={t => { const n = [...form.modifiers]; n[i].value = t; setForm({ ...form, modifiers: n }); }} keyboardType="numeric" />
                                    <TouchableOpacity onPress={() => setForm({ ...form, modifiers: form.modifiers.filter((_, idx) => idx !== i) })}><Text className="text-red-400 ml-2">X</Text></TouchableOpacity>
                                </View>
                            ))}
                            <TouchableOpacity onPress={() => setSkillPickerVisible(true)} className="bg-gray-600 p-1 rounded self-start"><Text className="text-white text-xs">+ Modifier</Text></TouchableOpacity>
                        </View>

                        <TouchableOpacity onPress={handleSave} className="bg-blue-600 p-2 rounded items-center"><Text className="text-white font-bold">Save</Text></TouchableOpacity>
                        {editingId && <TouchableOpacity onPress={() => { setEditingId(null); setForm({ slug: '', name: '', typeSlug: '', price: '', slot: '', modifiers: [] }); }} className="mt-2 items-center"><Text className="text-gray-400">Cancel</Text></TouchableOpacity>}
                    </View>
                }
                renderItem={({ item }) => (
                    <View className="bg-gray-800 p-3 rounded mb-2 flex-row justify-between items-center">
                        <View className="flex-1">
                            <Text className="text-white font-bold">{item.name}</Text>
                            <Text className="text-gray-500 text-xs">{item.slug} | {item.typeSlug}</Text>
                            <Text className="text-gray-400 text-xs">Price: {item.price}</Text>
                        </View>
                        <TouchableOpacity onPress={() => handleEdit(item)} className="bg-gray-700 px-3 py-1 rounded">
                            <Text className="text-blue-400">Edit</Text>
                        </TouchableOpacity>
                    </View>
                )}
            />

            <TypePickerModal
                visible={pickerVisible}
                onClose={() => setPickerVisible(false)}
                types={types}
                onSelect={(slug: string) => { setForm({ ...form, typeSlug: slug }); setPickerVisible(false); }}
            />

            <Modal visible={skillPickerVisible} animationType="slide" transparent>
                <View className="flex-1 bg-black/80 justify-center p-4">
                    <View className="bg-gray-800 rounded-lg max-h-[80%] w-full">
                        <View className="p-4 border-b border-gray-700 flex-row justify-between items-center">
                            <Text className="text-white text-lg font-bold">Select Skill Modifier</Text>
                            <TouchableOpacity onPress={() => setSkillPickerVisible(false)}><Text className="text-blue-400">Close</Text></TouchableOpacity>
                        </View>
                        <FlatList
                            data={[
                                { slug: 'header_skills', name: '--- SKILLS ---', isHeader: true },
                                ...skills,
                                { slug: 'header_stats', name: '--- BATTLE & DUNGEON ---', isHeader: true },
                                ...STATIC_STATS
                            ]}
                            keyExtractor={item => item.slug}
                            renderItem={({ item }) => {
                                if (item.isHeader) {
                                    return <Text className="text-gray-500 font-bold p-2 text-xs">{item.name}</Text>;
                                }
                                return (
                                    <TouchableOpacity onPress={() => {
                                        setForm(f => ({ ...f, modifiers: [...f.modifiers, { skillSlug: item.slug, value: '1' }] }));
                                        setSkillPickerVisible(false);
                                    }} className="p-4 border-b border-gray-700">
                                        <Text className="text-white">{item.name} ({item.slug})</Text>
                                    </TouchableOpacity>
                                );
                            }}
                        />
                    </View>
                </View>
            </Modal>
        </View>
    );
};

const TypePickerModal = ({ visible, onClose, types, onSelect }: any) => {
    return (
        <Modal visible={visible} animationType="slide" transparent>
            <View className="flex-1 bg-black/80 justify-center p-4">
                <View className="bg-gray-800 rounded-lg max-h-[80%] w-full">
                    <View className="p-4 border-b border-gray-700 flex-row justify-between items-center">
                        <Text className="text-white text-lg font-bold">Select Type</Text>
                        <TouchableOpacity onPress={onClose}><Text className="text-blue-400">Close</Text></TouchableOpacity>
                    </View>
                    <FlatList
                        data={types}
                        keyExtractor={item => item.slug}
                        renderItem={({ item }) => (
                            <TouchableOpacity onPress={() => onSelect(item.slug)} className="p-4 border-b border-gray-700">
                                <Text className="text-white font-bold">{item.name}</Text>
                                <Text className="text-gray-500 text-xs">{item.slug}</Text>
                            </TouchableOpacity>
                        )}
                    />
                </View>
            </View>
        </Modal>
    );
};

// --- SKILL MANAGER ---

const SkillManager = ({ userToken }: any) => {
    const [skills, setSkills] = useState<any[]>([]);
    const [form, setForm] = useState({ slug: '', name: '', type: 'gathering', maxLevel: '99' });
    const [editingId, setEditingId] = useState<string | null>(null);

    const fetchSkills = async () => {
        try {
            const res = await fetch(`${API_URL}/admin/skills`, { headers: { Authorization: `Bearer ${userToken}` } });
            if (res.ok) setSkills(await res.json());
        } catch (e) { console.error(e); }
    };

    useEffect(() => { fetchSkills(); }, []);

    const handleSave = async () => {
        try {
            const url = editingId ? `${API_URL}/admin/skills/${editingId}` : `${API_URL}/admin/skills`;
            const method = editingId ? 'PUT' : 'POST';

            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userToken}` },
                body: JSON.stringify(form)
            });

            if (res.ok) {
                setForm({ slug: '', name: '', type: 'gathering', maxLevel: '99' });
                setEditingId(null);
                fetchSkills();
            } else {
                const err = await res.json();
                Alert.alert("Error", err.error || "Failed");
            }
        } catch (e) { Alert.alert("Error", "Network error"); }
    };

    const handleEdit = (s: any) => {
        setForm({ slug: s.slug, name: s.name, type: s.type, maxLevel: String(s.maxLevel) });
        setEditingId(s.slug);
    };

    const handleDelete = async (slug: string) => {
        Alert.alert("Confirm Delete", `Delete skill ${slug}?`, [
            { text: "Cancel", style: "cancel" },
            {
                text: "Delete", style: "destructive", onPress: async () => {
                    try {
                        const res = await fetch(`${API_URL}/admin/skills/${slug}`, { method: 'DELETE', headers: { Authorization: `Bearer ${userToken}` } });
                        if (res.ok) fetchSkills();
                        else {
                            const err = await res.json();
                            Alert.alert("Error", err.error || "Failed. Skill might be in use.");
                        }
                    } catch (e) { Alert.alert("Error", "Network error"); }
                }
            }
        ]);
    };

    return (
        <View className="flex-1">
            <ScrollView className="bg-gray-800 p-4 rounded mb-4" style={{ maxHeight: 320 }}>
                <Text className="text-white font-bold mb-2">{editingId ? 'Edit Skill' : 'New Skill'}</Text>
                <TextInput className="bg-gray-700 text-white p-2 rounded mb-2" placeholder="Slug (ID)" placeholderTextColor="#666" value={form.slug} onChangeText={t => setForm({ ...form, slug: t })} editable={!editingId} />
                <TextInput className="bg-gray-700 text-white p-2 rounded mb-2" placeholder="Display Name" placeholderTextColor="#666" value={form.name} onChangeText={t => setForm({ ...form, name: t })} />

                <View className="flex-row mb-2">
                    {['gathering', 'crafting', 'combat'].map(t => (
                        <TouchableOpacity key={t} onPress={() => setForm({ ...form, type: t })} className={`p-2 mr-2 rounded ${form.type === t ? 'bg-blue-600' : 'bg-gray-700'}`}>
                            <Text className="text-white capitalize">{t}</Text>
                        </TouchableOpacity>
                    ))}
                </View>

                <TextInput className="bg-gray-700 text-white p-2 rounded mb-2" placeholder="Max Level" placeholderTextColor="#666" value={form.maxLevel} onChangeText={t => setForm({ ...form, maxLevel: t })} keyboardType="numeric" />

                <TouchableOpacity onPress={handleSave} className="bg-blue-600 p-2 rounded items-center"><Text className="text-white font-bold">Save</Text></TouchableOpacity>
                {editingId && <TouchableOpacity onPress={() => { setEditingId(null); setForm({ slug: '', name: '', type: 'gathering', maxLevel: '99' }); }} className="mt-2 items-center"><Text className="text-gray-400">Cancel</Text></TouchableOpacity>}
            </ScrollView>

            <FlatList
                data={skills}
                keyExtractor={item => item.slug}
                renderItem={({ item }) => (
                    <View className="bg-gray-800 p-3 rounded mb-2 flex-row justify-between items-center">
                        <View className="flex-1">
                            <Text className="text-white font-bold">{item.name}</Text>
                            <Text className="text-gray-500 text-xs">{item.slug} | {item.type} | Max: {item.maxLevel}</Text>
                        </View>
                        <View className="flex-row">
                            <TouchableOpacity onPress={() => handleEdit(item)} className="bg-gray-700 px-3 py-1 rounded mr-2">
                                <Text className="text-blue-400">Edit</Text>
                            </TouchableOpacity>
                            <TouchableOpacity onPress={() => handleDelete(item.slug)} className="bg-red-900 px-3 py-1 rounded">
                                <Text className="text-white">Del</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                )}
            />
        </View>
    );
};

// --- ENEMY MANAGER ---

const EnemyManager = ({ userToken }: any) => {
    const [enemies, setEnemies] = useState<any[]>([]);
    const [items, setItems] = useState<any[]>([]); // For drop picker
    const [pickerVisible, setPickerVisible] = useState(false);

    const [form, setForm] = useState({
        slug: '', name: '', level: '1', xp: '10',
        minHp: '10', maxHp: '10',
        minAtk: '1', maxAtk: '1',
        minDef: '0', maxDef: '0',
        speed: '1',
        minGold: '0', maxGold: '10',
        drops: [] as any[] // { itemSlug, chance, minQuantity, maxQuantity, newItemSlug? }
    });

    // Temp state for adding a drop
    const [newDrop, setNewDrop] = useState({ itemSlug: '', chance: '1.0', minQuantity: '1', maxQuantity: '1' });

    const [editingId, setEditingId] = useState<string | null>(null);

    const fetchData = async () => {
        try {
            const [enemiesRes, itemsRes] = await Promise.all([
                fetch(`${API_URL}/admin/enemies`, { headers: { Authorization: `Bearer ${userToken}` } }),
                fetch(`${API_URL}/admin/items`, { headers: { Authorization: `Bearer ${userToken}` } })
            ]);
            if (enemiesRes.ok) setEnemies(await enemiesRes.json());
            if (itemsRes.ok) setItems(await itemsRes.json());
        } catch (e) { console.error(e); }
    };

    useEffect(() => { fetchData(); }, []);

    const handleSave = async () => {
        try {
            const url = editingId ? `${API_URL}/admin/enemies/${editingId}` : `${API_URL}/admin/enemies`;
            const method = editingId ? 'PUT' : 'POST';

            // Clean up drops before sending
            const payload = {
                ...form,
                drops: form.drops.map(d => ({
                    itemSlug: d.itemSlug,
                    chance: d.chance,
                    minQuantity: d.minQuantity,
                    maxQuantity: d.maxQuantity
                }))
            };

            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userToken}` },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                resetForm();
                fetchData();
            } else {
                const err = await res.json();
                Alert.alert("Error", err.error || "Failed");
            }
        } catch (e) { Alert.alert("Error", "Network error"); }
    };

    const resetForm = () => {
        setForm({
            slug: '', name: '', level: '1', xp: '10',
            minHp: '10', maxHp: '10',
            minAtk: '1', maxAtk: '1',
            minDef: '0', maxDef: '0',
            speed: '1',
            minGold: '0', maxGold: '10',
            drops: []
        });
        setNewDrop({ itemSlug: '', chance: '1.0', minQuantity: '1', maxQuantity: '1' });
        setEditingId(null);
    };

    const handleEdit = (e: any) => {
        setForm({
            slug: e.slug, name: e.name, level: String(e.level), xp: String(e.xp || 10),
            minHp: String(e.minHp), maxHp: String(e.maxHp),
            minAtk: String(e.minAtk), maxAtk: String(e.maxAtk),
            minDef: String(e.minDef), maxDef: String(e.maxDef),
            speed: String(e.speed),
            minGold: String(e.minGold), maxGold: String(e.maxGold),
            drops: e.drops ? e.drops.map((d: any) => ({
                itemSlug: d.item.slug, // Map from backend structure
                chance: String(d.chance),
                minQuantity: String(d.minQuantity),
                maxQuantity: String(d.maxQuantity)
            })) : []
        });
        setEditingId(e.slug);
    };

    const handleDelete = async (slug: string) => {
        Alert.alert("Confirm Delete", `Delete enemy ${slug}?`, [
            { text: "Cancel", style: "cancel" },
            {
                text: "Delete", style: "destructive", onPress: async () => {
                    try {
                        const res = await fetch(`${API_URL}/admin/enemies/${slug}`, { method: 'DELETE', headers: { Authorization: `Bearer ${userToken}` } });
                        if (res.ok) fetchData();
                        else {
                            const err = await res.json();
                            Alert.alert("Error", err.error || "Failed");
                        }
                    } catch (e) { Alert.alert("Error", "Network error"); }
                }
            }
        ]);
    };

    const addDrop = () => {
        if (!newDrop.itemSlug) return Alert.alert("Error", "Select an item");
        setForm({ ...form, drops: [...form.drops, { ...newDrop }] });
        setNewDrop({ itemSlug: '', chance: '1.0', minQuantity: '1', maxQuantity: '1' });
    };

    const removeDrop = (index: number) => {
        const newDrops = [...form.drops];
        newDrops.splice(index, 1);
        setForm({ ...form, drops: newDrops });
    };

    return (
        <View className="flex-1">
            <ScrollView className="bg-gray-800 p-4 rounded mb-4" style={{ maxHeight: 500 }}>
                <Text className="text-white font-bold mb-2">{editingId ? 'Edit Enemy' : 'New Enemy'}</Text>

                <View className="flex-row gap-2">
                    <TextInput className="bg-gray-700 text-white p-2 rounded mb-2 flex-1" placeholder="Slug" placeholderTextColor="#666" value={form.slug} onChangeText={t => setForm({ ...form, slug: t })} editable={!editingId} />
                    <TextInput className="bg-gray-700 text-white p-2 rounded mb-2 flex-1" placeholder="Name" placeholderTextColor="#666" value={form.name} onChangeText={t => setForm({ ...form, name: t })} />
                    <TextInput className="bg-gray-700 text-white p-2 rounded mb-2 w-16" placeholder="Lvl" placeholderTextColor="#666" value={form.level} onChangeText={t => setForm({ ...form, level: t })} keyboardType="numeric" />
                    <TextInput className="bg-gray-700 text-white p-2 rounded mb-2 w-16" placeholder="XP" placeholderTextColor="#666" value={form.xp} onChangeText={t => setForm({ ...form, xp: t })} keyboardType="numeric" />
                </View>

                <Text className="text-gray-400 text-xs mb-1">HP (Min-Max)</Text>
                <View className="flex-row gap-2 mb-2">
                    <TextInput className="bg-gray-700 text-white p-2 rounded flex-1" placeholder="Min HP" placeholderTextColor="#666" value={form.minHp} onChangeText={t => setForm({ ...form, minHp: t })} keyboardType="numeric" />
                    <TextInput className="bg-gray-700 text-white p-2 rounded flex-1" placeholder="Max HP" placeholderTextColor="#666" value={form.maxHp} onChangeText={t => setForm({ ...form, maxHp: t })} keyboardType="numeric" />
                </View>

                {/* Atk, Def, Speed, Gold (Skipping full detail for brevity but keeping implementation) */}
                <View className="flex-row gap-2 mb-2">
                    <TextInput className="bg-gray-700 text-white p-2 rounded flex-1" placeholder="Min Atk" value={form.minAtk} onChangeText={t => setForm({ ...form, minAtk: t })} keyboardType="numeric" />
                    <TextInput className="bg-gray-700 text-white p-2 rounded flex-1" placeholder="Max Atk" value={form.maxAtk} onChangeText={t => setForm({ ...form, maxAtk: t })} keyboardType="numeric" />
                    <TextInput className="bg-gray-700 text-white p-2 rounded flex-1" placeholder="Min Def" value={form.minDef} onChangeText={t => setForm({ ...form, minDef: t })} keyboardType="numeric" />
                    <TextInput className="bg-gray-700 text-white p-2 rounded flex-1" placeholder="Max Def" value={form.maxDef} onChangeText={t => setForm({ ...form, maxDef: t })} keyboardType="numeric" />
                </View>
                <View className="flex-row gap-2 mb-2">
                    <TextInput className="bg-gray-700 text-white p-2 rounded flex-1" placeholder="Speed" value={form.speed} onChangeText={t => setForm({ ...form, speed: t })} keyboardType="numeric" />
                    <TextInput className="bg-gray-700 text-white p-2 rounded flex-1" placeholder="Min Gold" value={form.minGold} onChangeText={t => setForm({ ...form, minGold: t })} keyboardType="numeric" />
                    <TextInput className="bg-gray-700 text-white p-2 rounded flex-1" placeholder="Max Gold" value={form.maxGold} onChangeText={t => setForm({ ...form, maxGold: t })} keyboardType="numeric" />
                </View>

                {/* DROPS */}
                <Text className="text-gray-400 text-xs mb-1 font-bold">Drops</Text>
                <View className="bg-gray-700 p-2 rounded mb-2">
                    <View className="flex-row gap-2 mb-2 items-center">
                        <TouchableOpacity onPress={() => setPickerVisible(true)} className="flex-1 bg-gray-600 p-2 rounded">
                            <Text className={newDrop.itemSlug ? "text-white" : "text-gray-400"}>{newDrop.itemSlug || "Select Item"}</Text>
                        </TouchableOpacity>
                        <TextInput className="bg-gray-600 text-white p-2 rounded w-16" placeholder="%" value={newDrop.chance} onChangeText={t => setNewDrop({ ...newDrop, chance: t })} keyboardType="numeric" />
                        <TextInput className="bg-gray-600 text-white p-2 rounded w-12" placeholder="Min" value={newDrop.minQuantity} onChangeText={t => setNewDrop({ ...newDrop, minQuantity: t })} keyboardType="numeric" />
                        <TextInput className="bg-gray-600 text-white p-2 rounded w-12" placeholder="Max" value={newDrop.maxQuantity} onChangeText={t => setNewDrop({ ...newDrop, maxQuantity: t })} keyboardType="numeric" />
                        <TouchableOpacity onPress={addDrop} className="bg-green-600 p-2 rounded"><Text className="text-white">+</Text></TouchableOpacity>
                    </View>

                    {form.drops.map((d, i) => (
                        <View key={i} className="flex-row justify-between items-center border-t border-gray-600 pt-1 mt-1">
                            <Text className="text-white text-xs">{d.itemSlug} ({d.chance}) [{d.minQuantity}-{d.maxQuantity}]</Text>
                            <TouchableOpacity onPress={() => removeDrop(i)}><Text className="text-red-400 text-xs">X</Text></TouchableOpacity>
                        </View>
                    ))}
                </View>

                <TouchableOpacity onPress={handleSave} className="bg-blue-600 p-2 rounded items-center"><Text className="text-white font-bold">Save</Text></TouchableOpacity>
                {editingId && <TouchableOpacity onPress={resetForm} className="mt-2 items-center"><Text className="text-gray-400">Cancel</Text></TouchableOpacity>}
            </ScrollView>

            <FlatList
                data={enemies}
                keyExtractor={item => item.slug}
                renderItem={({ item }) => (
                    <View className="bg-gray-800 p-3 rounded mb-2 flex-row justify-between items-center">
                        <View className="flex-1">
                            <Text className="text-white font-bold">{item.name} <Text className="text-gray-400 text-xs">(Lvl {item.level})</Text></Text>
                            <Text className="text-gray-500 text-xs">{item.slug} | HP: {item.maxHp} | XP: {item.xp || 10}</Text>
                        </View>
                        <View className="flex-row">
                            <TouchableOpacity onPress={() => handleEdit(item)} className="bg-gray-700 px-3 py-1 rounded mr-2">
                                <Text className="text-blue-400">Edit</Text>
                            </TouchableOpacity>
                            <TouchableOpacity onPress={() => handleDelete(item.slug)} className="bg-red-900 px-3 py-1 rounded">
                                <Text className="text-white">Del</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                )}
            />

            <Modal visible={pickerVisible} animationType="slide" transparent>
                <View className="flex-1 bg-black/80 justify-center p-4">
                    <View className="bg-gray-800 rounded-lg max-h-[80%] w-full">
                        <View className="p-4 border-b border-gray-700 flex-row justify-between items-center">
                            <Text className="text-white text-lg font-bold">Select Item</Text>
                            <TouchableOpacity onPress={() => setPickerVisible(false)}><Text className="text-blue-400">Close</Text></TouchableOpacity>
                        </View>
                        <FlatList
                            data={items}
                            keyExtractor={item => item.slug}
                            initialNumToRender={20}
                            renderItem={({ item }) => (
                                <TouchableOpacity onPress={() => { setNewDrop({ ...newDrop, itemSlug: item.slug }); setPickerVisible(false); }} className="p-4 border-b border-gray-700">
                                    <Text className="text-white font-bold">{item.name}</Text>
                                    <Text className="text-gray-500 text-xs">{item.slug}</Text>
                                </TouchableOpacity>
                            )}
                        />
                    </View>
                </View>
            </Modal>
        </View>
    );
};

// --- SHOP MANAGER ---

const ShopManager = ({ userToken }: any) => {
    const [shops, setShops] = useState<any[]>([]);
    const [items, setItems] = useState<any[]>([]);
    const [recipes, setRecipes] = useState<any[]>([]);
    const [availableLocations, setAvailableLocations] = useState<any[]>([]);
    const [pickerType, setPickerType] = useState<'item' | 'recipe' | null>(null);
    const [locationPickerVisible, setLocationPickerVisible] = useState(false);
    const [form, setForm] = useState({
        slug: '', name: '', restockHours: '24',
        items: [] as { type: 'item' | 'recipe', slug: string, price: string, maxStock: string }[],
        locations: [] as string[]
    });
    const [editingId, setEditingId] = useState<string | null>(null);

    const fetchData = async () => {
        try {
            const [sRes, iRes, rRes, lRes] = await Promise.all([
                fetch(`${API_URL}/admin/shops`, { headers: { Authorization: `Bearer ${userToken}` } }),
                fetch(`${API_URL}/admin/items`, { headers: { Authorization: `Bearer ${userToken}` } }),
                fetch(`${API_URL}/admin/recipes`, { headers: { Authorization: `Bearer ${userToken}` } }),
                fetch(`${API_URL}/admin/locations`, { headers: { Authorization: `Bearer ${userToken}` } })
            ]);
            if (sRes.ok) setShops(await sRes.json());
            if (iRes.ok) setItems(await iRes.json());
            if (rRes.ok) setRecipes(await rRes.json());
            if (lRes.ok) setAvailableLocations(await lRes.json());
        } catch (e) { console.error(e); }
    };

    useEffect(() => { fetchData(); }, []);

    const handleSave = async () => {
        const payload = {
            ...form,
            restockHours: parseInt(form.restockHours) || 24,
            items: form.items.map(i => ({
                ...i,
                price: parseInt(i.price) || 0,
                maxStock: parseInt(i.maxStock) || 1
            }))
        };

        try {
            const url = editingId ? `${API_URL}/admin/shops/${editingId}` : `${API_URL}/admin/shops`;
            const method = editingId ? 'PUT' : 'POST';
            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userToken}` },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                resetForm();
                fetchData();
            } else {
                const err = await res.json();
                Alert.alert("Error", err.error || "Failed");
            }
        } catch (e) { Alert.alert("Error", "Network error"); }
    };

    const resetForm = () => {
        setForm({ slug: '', name: '', restockHours: '24', items: [], locations: [] });
        setEditingId(null);
    };

    const handleEdit = (s: any) => {
        setForm({
            slug: s.slug, name: s.name, restockHours: String(s.restockHours),
            items: (s.items || []).map((i: any) => ({ ...i, price: String(i.price), maxStock: String(i.maxStock) })),
            locations: s.locations ? s.locations.map((l: any) => l.id) : []
        });
        setEditingId(s.slug);
    };

    const handleDelete = async (slug: string) => {
        try {
            const res = await fetch(`${API_URL}/admin/shops/${slug}`, { method: 'DELETE', headers: { Authorization: `Bearer ${userToken}` } });
            if (res.ok) fetchData();
        } catch (e) { console.error(e); }
    };

    const addItem = (slug: string) => {
        setForm(f => ({
            ...f,
            items: [...f.items, { type: pickerType!, slug, price: '10', maxStock: '10' }]
        }));
        setPickerType(null);
    };

    const toggleLocation = (locId: string) => {
        if (form.locations.includes(locId)) {
            setForm({ ...form, locations: form.locations.filter(id => id !== locId) });
        } else {
            setForm({ ...form, locations: [...form.locations, locId] });
        }
    };

    return (
        <View className="flex-1">
            <ScrollView className="bg-gray-800 p-4 rounded mb-4" style={{ maxHeight: 600 }}>
                <Text className="text-white font-bold mb-2">{editingId ? 'Edit Shop' : 'New Shop'}</Text>
                <View className="flex-row gap-2 mb-2">
                    <TextInput className="bg-gray-700 text-white p-2 rounded flex-1" placeholder="Slug" value={form.slug} onChangeText={t => setForm({ ...form, slug: t })} editable={!editingId} />
                    <TextInput className="bg-gray-700 text-white p-2 rounded flex-1" placeholder="Name" value={form.name} onChangeText={t => setForm({ ...form, name: t })} />
                    <TextInput className="bg-gray-700 text-white p-2 rounded w-20" placeholder="Restock (h)" value={form.restockHours} onChangeText={t => setForm({ ...form, restockHours: t })} keyboardType="numeric" />
                </View>

                <Text className="text-gray-400 text-xs mb-1 font-bold">Inventory</Text>
                <View className="bg-gray-700 p-2 rounded mb-2">
                    {form.items.map((item, i) => (
                        <View key={i} className="flex-row items-center mb-1 gap-2">
                            <Text className="text-white text-xs w-8">{item.type === 'item' ? 'Itm' : 'Rec'}</Text>
                            <Text className="text-white text-xs flex-1">{item.slug}</Text>
                            <TextInput className="bg-gray-600 text-white p-1 rounded w-16 text-xs" placeholder="Price" value={item.price} onChangeText={t => { const n = [...form.items]; n[i].price = t; setForm({ ...form, items: n }); }} keyboardType="numeric" />
                            <TextInput className="bg-gray-600 text-white p-1 rounded w-12 text-xs" placeholder="Stk" value={item.maxStock} onChangeText={t => { const n = [...form.items]; n[i].maxStock = t; setForm({ ...form, items: n }); }} keyboardType="numeric" />
                            <TouchableOpacity onPress={() => setForm({ ...form, items: form.items.filter((_, idx) => idx !== i) })}><Text className="text-red-400 ml-2">X</Text></TouchableOpacity>
                        </View>
                    ))}
                    <View className="flex-row gap-2 mt-2">
                        <TouchableOpacity onPress={() => setPickerType('item')} className="bg-gray-600 p-1 rounded"><Text className="text-white text-xs">+ Item</Text></TouchableOpacity>
                        <TouchableOpacity onPress={() => setPickerType('recipe')} className="bg-gray-600 p-1 rounded"><Text className="text-white text-xs">+ Recipe</Text></TouchableOpacity>
                    </View>
                </View>

                <TouchableOpacity onPress={() => setLocationPickerVisible(true)} className="bg-gray-700 p-2 rounded mb-2">
                    <Text className="text-white">Locations: {form.locations.length > 0 ? `${form.locations.length} selected` : 'Select Locations'}</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={handleSave} className="bg-blue-600 p-2 rounded items-center"><Text className="text-white font-bold">Save</Text></TouchableOpacity>
                {editingId && <TouchableOpacity onPress={resetForm} className="mt-2 items-center"><Text className="text-gray-400">Cancel</Text></TouchableOpacity>}
            </ScrollView>

            <FlatList
                data={shops}
                keyExtractor={i => i.slug}
                renderItem={({ item }) => (
                    <View className="bg-gray-800 p-3 rounded mb-2 flex-row justify-between items-center">
                        <View>
                            <Text className="text-white font-bold">{item.name}</Text>
                            <Text className="text-gray-500 text-xs">{item.slug} ({item.items?.length || 0} items) - {item.restockHours}h</Text>
                            <Text className="text-gray-400 text-xs">{item.locations?.length || 0} Locations</Text>
                        </View>
                        <View className="flex-row gap-2">
                            <TouchableOpacity onPress={() => handleEdit(item)} className="bg-gray-700 px-2 py-1 rounded"><Text className="text-blue-400">Edit</Text></TouchableOpacity>
                            <TouchableOpacity onPress={() => handleDelete(item.slug)} className="bg-red-900 px-2 py-1 rounded"><Text className="text-white">Del</Text></TouchableOpacity>
                        </View>
                    </View>
                )}
            />

            <Modal visible={pickerType !== null} animationType="fade" transparent>
                <View className="flex-1 bg-black/80 justify-center p-4">
                    <View className="bg-gray-800 rounded-lg max-h-[80%] w-full">
                        <View className="p-4 border-b border-gray-700 flex-row justify-between items-center">
                            <Text className="text-white text-lg font-bold">Select {pickerType === 'item' ? 'Item' : 'Recipe'}</Text>
                            <TouchableOpacity onPress={() => setPickerType(null)}><Text className="text-blue-400">Close</Text></TouchableOpacity>
                        </View>
                        <FlatList
                            data={pickerType === 'item' ? items : recipes}
                            keyExtractor={i => i.slug}
                            renderItem={({ item }) => (
                                <TouchableOpacity onPress={() => addItem(item.slug)} className="p-4 border-b border-gray-700">
                                    <Text className="text-white">{item.name} ({item.slug})</Text>
                                </TouchableOpacity>
                            )}
                        />
                    </View>
                </View>
            </Modal>

            <Modal visible={locationPickerVisible} animationType="slide" transparent>
                <View className="flex-1 bg-black/80 justify-center p-4">
                    <View className="bg-gray-800 rounded-lg max-h-[80%] w-full">
                        <View className="p-4 border-b border-gray-700 flex-row justify-between items-center">
                            <Text className="text-white text-lg font-bold">Select Locations</Text>
                            <TouchableOpacity onPress={() => setLocationPickerVisible(false)}><Text className="text-blue-400">Done</Text></TouchableOpacity>
                        </View>
                        <FlatList
                            data={availableLocations}
                            keyExtractor={item => item.id}
                            renderItem={({ item }) => (
                                <TouchableOpacity onPress={() => toggleLocation(item.id)} className="p-4 border-b border-gray-700 flex-row justify-between">
                                    <Text className="text-white">{item.name} ({item.mapId})</Text>
                                    {form.locations.includes(item.id) && <Text className="text-green-400">✓</Text>}
                                </TouchableOpacity>
                            )}
                        />
                    </View>
                </View>
            </Modal>
        </View>
    );
};

// --- RECIPE MANAGER ---

const RecipeManager = ({ userToken }: any) => {
    const [recipes, setRecipes] = useState<any[]>([]);
    const [items, setItems] = useState<any[]>([]);
    const [skills, setSkills] = useState<any[]>([]);
    const [pickerType, setPickerType] = useState<'item' | 'skill' | null>(null);
    const [pickerCallback, setPickerCallback] = useState<((slug: string) => void) | null>(null);

    const [form, setForm] = useState({
        slug: '', name: '', skill: 'smithing', level: '1', xp: '10', craftTime: '2',
        ingredients: [] as { slug: string, qty: string }[],
        resultItemSlug: '', resultQuantity: '1',
        isSecret: false, description: ''
    });
    const [editingId, setEditingId] = useState<string | null>(null);

    const fetchData = async () => {
        try {
            const [rRes, iRes, sRes] = await Promise.all([
                fetch(`${API_URL}/admin/recipes`, { headers: { Authorization: `Bearer ${userToken}` } }),
                fetch(`${API_URL}/admin/items`, { headers: { Authorization: `Bearer ${userToken}` } }),
                fetch(`${API_URL}/admin/skills`, { headers: { Authorization: `Bearer ${userToken}` } })
            ]);
            if (rRes.ok) setRecipes(await rRes.json());
            if (iRes.ok) setItems(await iRes.json());
            if (sRes.ok) setSkills(await sRes.json());
        } catch (e) { console.error(e); }
    };

    useEffect(() => { fetchData(); }, []);

    const handleSave = async () => {
        const ingredientsJSON: any = {};
        form.ingredients.forEach(i => ingredientsJSON[i.slug] = parseInt(i.qty) || 1);

        const payload = {
            ...form,
            craftTime: parseInt(form.craftTime) || 2,
            level: parseInt(form.level) || 1,
            xp: parseInt(form.xp) || 10,
            resultQuantity: parseInt(form.resultQuantity) || 1,
            ingredients: ingredientsJSON
        };

        try {
            const url = editingId ? `${API_URL}/admin/recipes/${editingId}` : `${API_URL}/admin/recipes`;
            const method = editingId ? 'PUT' : 'POST';
            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userToken}` },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                resetForm();
                fetchData();
            } else {
                const err = await res.json();
                Alert.alert("Error", err.error || "Failed");
            }
        } catch (e) { Alert.alert("Error", "Network error"); }
    };

    const resetForm = () => {
        setForm({
            slug: '', name: '', skill: 'smithing', level: '1', xp: '10', craftTime: '2',
            ingredients: [], resultItemSlug: '', resultQuantity: '1',
            isSecret: false, description: ''
        });
        setEditingId(null);
    };

    const handleEdit = (r: any) => {
        const ingreds = [];
        if (r.ingredients) {
            for (const [slug, qty] of Object.entries(r.ingredients)) {
                ingreds.push({ slug, qty: String(qty) });
            }
        }
        setForm({
            slug: r.slug, name: r.name, skill: r.skill, level: String(r.level),
            xp: String(r.xp), craftTime: String(r.craftTime),
            ingredients: ingreds,
            resultItemSlug: r.resultItemSlug,
            resultQuantity: String(r.resultQuantity),
            isSecret: r.isSecret,
            description: r.description || ''
        });
        setEditingId(r.slug);
    };

    const handleDelete = async (slug: string) => {
        try {
            const res = await fetch(`${API_URL}/admin/recipes/${slug}`, { method: 'DELETE', headers: { Authorization: `Bearer ${userToken}` } });
            if (res.ok) fetchData();
        } catch (e) { console.error(e); }
    };

    // Pickers
    const pickIngredient = () => {
        setPickerType('item');
        setPickerCallback(() => (slug: string) => setForm(f => ({ ...f, ingredients: [...f.ingredients, { slug, qty: '1' }] })));
    };
    const pickResult = () => {
        setPickerType('item');
        setPickerCallback(() => (slug: string) => setForm(f => ({ ...f, resultItemSlug: slug })));
    };
    const pickSkill = () => {
        setPickerType('skill');
        setPickerCallback(() => (slug: string) => setForm(f => ({ ...f, skill: slug })));
    };

    return (
        <View className="flex-1">
            <ScrollView className="bg-gray-800 p-4 rounded mb-4" style={{ maxHeight: 600 }}>
                <Text className="text-white font-bold mb-2">{editingId ? 'Edit Recipe' : 'New Recipe'}</Text>

                <View className="flex-row gap-2">
                    <TextInput className="bg-gray-700 text-white p-2 rounded mb-2 flex-1" placeholder="Slug" placeholderTextColor="#666" value={form.slug} onChangeText={t => setForm({ ...form, slug: t })} editable={!editingId} />
                    <TextInput className="bg-gray-700 text-white p-2 rounded mb-2 flex-1" placeholder="Name" placeholderTextColor="#666" value={form.name} onChangeText={t => setForm({ ...form, name: t })} />
                </View>

                <View className="flex-row gap-2 mb-2">
                    <TouchableOpacity onPress={pickSkill} className="bg-gray-700 p-2 rounded flex-1">
                        <Text className="text-white">Skill: {form.skill}</Text>
                    </TouchableOpacity>
                    <TextInput className="bg-gray-700 text-white p-2 rounded w-16" placeholder="Lvl" value={form.level} onChangeText={t => setForm({ ...form, level: t })} keyboardType="numeric" />
                    <TextInput className="bg-gray-700 text-white p-2 rounded w-16" placeholder="XP" value={form.xp} onChangeText={t => setForm({ ...form, xp: t })} keyboardType="numeric" />
                    <TextInput className="bg-gray-700 text-white p-2 rounded w-16" placeholder="Secs" value={form.craftTime} onChangeText={t => setForm({ ...form, craftTime: t })} keyboardType="numeric" />
                </View>

                {/* Ingredients */}
                <Text className="text-gray-400 text-xs mb-1 font-bold">Ingredients</Text>
                <View className="bg-gray-700 p-2 rounded mb-2">
                    {form.ingredients.map((ing, i) => (
                        <View key={i} className="flex-row items-center mb-1">
                            <Text className="text-white text-xs flex-1">{ing.slug}</Text>
                            <TextInput className="bg-gray-600 text-white p-1 rounded w-12 text-xs" value={ing.qty} onChangeText={t => { const n = [...form.ingredients]; n[i].qty = t; setForm({ ...form, ingredients: n }); }} keyboardType="numeric" />
                            <TouchableOpacity onPress={() => setForm({ ...form, ingredients: form.ingredients.filter((_, idx) => idx !== i) })}><Text className="text-red-400 ml-2">X</Text></TouchableOpacity>
                        </View>
                    ))}
                    <TouchableOpacity onPress={pickIngredient} className="bg-gray-600 p-1 rounded self-start"><Text className="text-white text-xs">+ Ingredient</Text></TouchableOpacity>
                </View>

                {/* Result */}
                <Text className="text-gray-400 text-xs mb-1 font-bold">Result</Text>
                <View className="flex-row gap-2 mb-2">
                    <TouchableOpacity onPress={pickResult} className="bg-gray-700 p-2 rounded flex-1">
                        <Text className={form.resultItemSlug ? "text-white" : "text-gray-400"}>{form.resultItemSlug || "Select Item"}</Text>
                    </TouchableOpacity>
                    <TextInput className="bg-gray-700 text-white p-2 rounded w-16" placeholder="Qty" value={form.resultQuantity} onChangeText={t => setForm({ ...form, resultQuantity: t })} keyboardType="numeric" />
                </View>

                {/* Flags */}
                <View className="flex-row gap-4 mb-2 items-center">
                    <TouchableOpacity onPress={() => setForm({ ...form, isSecret: !form.isSecret })} className="flex-row items-center">
                        <View className={`w-4 h-4 border border-gray-400 mr-2 ${form.isSecret ? 'bg-blue-500' : ''}`} />
                        <Text className="text-white text-xs">Locked (Requires Unlock)</Text>
                    </TouchableOpacity>
                </View>

                <TouchableOpacity onPress={handleSave} className="bg-blue-600 p-2 rounded items-center"><Text className="text-white font-bold">Save</Text></TouchableOpacity>
                {editingId && <TouchableOpacity onPress={resetForm} className="mt-2 items-center"><Text className="text-gray-400">Cancel</Text></TouchableOpacity>}
            </ScrollView>

            <FlatList
                data={recipes}
                keyExtractor={item => item.slug}
                renderItem={({ item }) => (
                    <View className="bg-gray-800 p-3 rounded mb-2 flex-row justify-between items-center">
                        <View className="flex-1">
                            <Text className="text-white font-bold">{item.name}</Text>
                            <Text className="text-gray-500 text-xs text-xs">{item.slug} (Lvl {item.level} {item.skill})</Text>
                            <Text className="text-gray-400 text-xs">Result: {item.resultItemSlug} x{item.resultQuantity}</Text>
                        </View>
                        <View className="flex-row gap-2">
                            <TouchableOpacity onPress={() => handleEdit(item)} className="bg-gray-700 px-2 py-1 rounded"><Text className="text-blue-400">Edit</Text></TouchableOpacity>
                            <TouchableOpacity onPress={() => handleDelete(item.slug)} className="bg-red-900 px-2 py-1 rounded"><Text className="text-white">Del</Text></TouchableOpacity>
                        </View>
                    </View>
                )}
            />

            {/* Picker */}
            <Modal visible={pickerType !== null} animationType="fade" transparent>
                <View className="flex-1 bg-black/80 justify-center p-4">
                    <View className="bg-gray-800 rounded-lg max-h-[80%] w-full">
                        <View className="p-4 border-b border-gray-700 flex-row justify-between items-center">
                            <Text className="text-white text-lg font-bold">Select {pickerType === 'item' ? 'Item' : 'Skill'}</Text>
                            <TouchableOpacity onPress={() => setPickerType(null)}><Text className="text-blue-400">Close</Text></TouchableOpacity>
                        </View>
                        <FlatList
                            data={pickerType === 'item' ? items : skills}
                            keyExtractor={i => i.slug}
                            initialNumToRender={20}
                            renderItem={({ item }) => (
                                <TouchableOpacity onPress={() => { if (pickerCallback) pickerCallback(item.slug); setPickerType(null); }} className="p-4 border-b border-gray-700">
                                    <Text className="text-white">{item.name} ({item.slug})</Text>
                                </TouchableOpacity>
                            )}
                        />
                    </View>
                </View>
            </Modal>
        </View>
    );
};

const NpcManager = ({ userToken }: any) => {
    const [npcs, setNpcs] = useState<any[]>([]);
    const [locations, setLocations] = useState<any[]>([]);
    const [form, setForm] = useState({ slug: '', name: '', text: '', locations: [] as string[] });
    const [editingId, setEditingId] = useState<string | null>(null);
    const [pickerVisible, setPickerVisible] = useState(false);

    const fetchData = async () => {
        try {
            const [nRes, lRes] = await Promise.all([
                fetch(`${API_URL}/admin/npcs`, { headers: { Authorization: `Bearer ${userToken}` } }),
                fetch(`${API_URL}/admin/locations`, { headers: { Authorization: `Bearer ${userToken}` } })
            ]);
            if (nRes.ok) setNpcs(await nRes.json());
            if (lRes.ok) setLocations(await lRes.json());
        } catch (e) { console.error(e); }
    };

    useEffect(() => { fetchData(); }, []);

    const handleSave = async () => {
        try {
            const url = editingId ? `${API_URL}/admin/npcs/${editingId}` : `${API_URL}/admin/npcs`;
            const method = editingId ? 'PUT' : 'POST';

            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userToken}` },
                body: JSON.stringify(form)
            });

            if (res.ok) {
                setForm({ slug: '', name: '', text: '', locations: [] });
                setEditingId(null);
                fetchData();
            } else {
                const err = await res.json();
                Alert.alert("Error", err.error || "Failed");
            }
        } catch (e) { Alert.alert("Error", "Network error"); }
    };

    const handleEdit = (n: any) => {
        setForm({
            slug: n.slug,
            name: n.name,
            text: n.text,
            locations: n.locations ? n.locations.map((l: any) => l.locationId) : []
        });
        setEditingId(n.slug);
    };

    const handleDelete = async (slug: string) => {
        Alert.alert("Confirm Delete", `Delete NPC ${slug}?`, [
            { text: "Cancel", style: "cancel" },
            {
                text: "Delete", style: "destructive", onPress: async () => {
                    try {
                        const res = await fetch(`${API_URL}/admin/npcs/${slug}`, { method: 'DELETE', headers: { Authorization: `Bearer ${userToken}` } });
                        if (res.ok) fetchData();
                    } catch (e) { Alert.alert("Error", "Network error"); }
                }
            }
        ]);
    };

    const toggleLocation = (locId: string) => {
        if (form.locations.includes(locId)) {
            setForm({ ...form, locations: form.locations.filter(id => id !== locId) });
        } else {
            setForm({ ...form, locations: [...form.locations, locId] });
        }
    };

    return (
        <View className="flex-1">
            <View className="bg-gray-800 p-4 rounded mb-4">
                <Text className="text-white font-bold mb-2">{editingId ? 'Edit NPC' : 'New NPC'}</Text>
                <TextInput className="bg-gray-700 text-white p-2 rounded mb-2" placeholder="Slug" placeholderTextColor="#666" value={form.slug} onChangeText={t => setForm({ ...form, slug: t })} editable={!editingId} />
                <TextInput className="bg-gray-700 text-white p-2 rounded mb-2" placeholder="Name" placeholderTextColor="#666" value={form.name} onChangeText={t => setForm({ ...form, name: t })} />
                <TextInput className="bg-gray-700 text-white p-2 rounded mb-2" placeholder="Dialogue" placeholderTextColor="#666" value={form.text} onChangeText={t => setForm({ ...form, text: t })} multiline />

                <TouchableOpacity onPress={() => setPickerVisible(true)} className="bg-gray-700 p-2 rounded mb-2">
                    <Text className="text-white">Locations: {form.locations.length > 0 ? `${form.locations.length} selected` : 'Select Locations'}</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={handleSave} className="bg-blue-600 p-2 rounded items-center"><Text className="text-white font-bold">Save</Text></TouchableOpacity>
                {editingId && <TouchableOpacity onPress={() => { setEditingId(null); setForm({ slug: '', name: '', text: '', locations: [] }); }} className="mt-2 items-center"><Text className="text-gray-400">Cancel</Text></TouchableOpacity>}
            </View>
            <FlatList
                data={npcs}
                keyExtractor={item => item.slug}
                renderItem={({ item }) => (
                    <View className="bg-gray-800 p-3 rounded mb-2 flex-row justify-between items-center">
                        <View className="flex-1">
                            <Text className="text-white font-bold">{item.name}</Text>
                            <Text className="text-gray-500 text-xs">{item.slug}</Text>
                            <Text className="text-gray-400 text-xs">{item.locations?.length || 0} Locations</Text>
                        </View>
                        <View className="flex-row">
                            <TouchableOpacity onPress={() => handleEdit(item)} className="bg-gray-700 px-3 py-1 rounded mr-2"><Text className="text-blue-400">Edit</Text></TouchableOpacity>
                            <TouchableOpacity onPress={() => handleDelete(item.slug)} className="bg-red-900 px-3 py-1 rounded"><Text className="text-white">Del</Text></TouchableOpacity>
                        </View>
                    </View>
                )}
            />

            <Modal visible={pickerVisible} animationType="slide" transparent>
                <View className="flex-1 bg-black/80 justify-center p-4">
                    <View className="bg-gray-800 rounded-lg max-h-[80%] w-full">
                        <View className="p-4 border-b border-gray-700 flex-row justify-between items-center">
                            <Text className="text-white text-lg font-bold">Select Locations</Text>
                            <TouchableOpacity onPress={() => setPickerVisible(false)}><Text className="text-blue-400">Done</Text></TouchableOpacity>
                        </View>
                        <FlatList
                            data={locations}
                            keyExtractor={item => item.id}
                            renderItem={({ item }) => (
                                <TouchableOpacity onPress={() => toggleLocation(item.id)} className="p-4 border-b border-gray-700 flex-row justify-between">
                                    <Text className="text-white">{item.name} ({item.mapId})</Text>
                                    {form.locations.includes(item.id) && <Text className="text-green-400">✓</Text>}
                                </TouchableOpacity>
                            )}
                        />
                    </View>
                </View>
            </Modal>
        </View>
    );
};

const QuestManager = ({ userToken }: any) => {
    const [quests, setQuests] = useState<any[]>([]);
    const [npcs, setNpcs] = useState<any[]>([]);
    const [skills, setSkills] = useState<any[]>([]);
    const [items, setItems] = useState<any[]>([]);
    const [recipes, setRecipes] = useState<any[]>([]);

    // Form State
    const [form, setForm] = useState({
        slug: '', title: '', description: '', npcSlug: '',
        reqItems: [] as { slug: string, qty: string }[],
        reqSkills: [] as { slug: string, level: string }[],
        rewItems: [] as { slug: string, qty: string }[],
        rewXp: '',
        rewSkillXp: [] as { slug: string, amount: string }[],
        rewGold: '',
        rewRecipes: [] as string[]
    });
    const [editingId, setEditingId] = useState<string | null>(null);

    // Pickers
    const [pickerType, setPickerType] = useState<'item' | 'skill' | 'recipe' | null>(null);
    const [pickerCallback, setPickerCallback] = useState<((slug: string) => void) | null>(null);

    const fetchData = async () => {
        try {
            const [qRes, nRes, sRes, iRes, rRes] = await Promise.all([
                fetch(`${API_URL}/admin/quests`, { headers: { Authorization: `Bearer ${userToken}` } }),
                fetch(`${API_URL}/admin/npcs`, { headers: { Authorization: `Bearer ${userToken}` } }),
                fetch(`${API_URL}/admin/skills`, { headers: { Authorization: `Bearer ${userToken}` } }),
                fetch(`${API_URL}/admin/items`, { headers: { Authorization: `Bearer ${userToken}` } }),
                fetch(`${API_URL}/admin/recipes`, { headers: { Authorization: `Bearer ${userToken}` } }),
            ]);
            if (qRes.ok) setQuests(await qRes.json());
            if (nRes.ok) setNpcs(await nRes.json());
            if (sRes.ok) setSkills(await sRes.json());
            if (iRes.ok) setItems(await iRes.json());
            if (rRes.ok) setRecipes(await rRes.json());
        } catch (e) { ShortLog(e); }
    };

    const ShortLog = (e: any) => console.log(e.message || e);

    useEffect(() => { fetchData(); }, []);

    const handleSave = async () => {
        // Construct JSONs
        const requirements: any = {};
        if (form.reqItems.length > 0) {
            requirements.items = {};
            form.reqItems.forEach(i => requirements.items[i.slug] = parseInt(i.qty) || 1);
        }
        if (form.reqSkills.length > 0) {
            requirements.skills = {};
            form.reqSkills.forEach(s => requirements.skills[s.slug] = parseInt(s.level) || 1);
        }

        const rewards: any = {};
        if (form.rewItems.length > 0) {
            rewards.items = {};
            form.rewItems.forEach(i => rewards.items[i.slug] = parseInt(i.qty) || 1);
        }
        if (form.rewSkillXp.length > 0) {
            rewards.skillXp = {};
            form.rewSkillXp.forEach(s => rewards.skillXp[s.slug] = parseInt(s.amount) || 10);
        }
        if (form.rewXp) rewards.xp = parseInt(form.rewXp);
        if (form.rewGold) rewards.gold = parseInt(form.rewGold);
        if (form.rewRecipes.length > 0) rewards.recipes = form.rewRecipes;

        try {
            const url = editingId ? `${API_URL}/admin/quests/${editingId}` : `${API_URL}/admin/quests`;
            const method = editingId ? 'PUT' : 'POST';

            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userToken}` },
                body: JSON.stringify({
                    slug: form.slug,
                    title: form.title,
                    description: form.description,
                    npcSlug: form.npcSlug,
                    requirements,
                    rewards
                })
            });

            if (res.ok) {
                resetForm();
                fetchData();
            } else {
                const err = await res.json();
                Alert.alert("Error", err.error || "Failed");
            }
        } catch (e) { Alert.alert("Error", "Network error"); }
    };

    const resetForm = () => {
        setForm({
            slug: '', title: '', description: '', npcSlug: '',
            reqItems: [], reqSkills: [], rewItems: [], rewXp: '', rewSkillXp: [], rewGold: '',
            rewRecipes: []
        });
        setEditingId(null);
    };

    const handleEdit = (q: any) => {
        const reqItems: any[] = [];
        const reqSkills: any[] = [];
        // Parse nested reqs
        if (q.requirements && q.requirements.items) {
            for (const [slug, qty] of Object.entries(q.requirements.items)) reqItems.push({ slug, qty: String(qty) });
        }
        if (q.requirements && q.requirements.skills) {
            for (const [slug, level] of Object.entries(q.requirements.skills)) reqSkills.push({ slug, level: String(level) });
        }
        // Parse nested rewards
        const rewItems: any[] = [];
        const rewSkillXp: any[] = [];
        if (q.rewards && q.rewards.items) {
            for (const [slug, qty] of Object.entries(q.rewards.items)) rewItems.push({ slug, qty: String(qty) });
        }
        if (q.rewards && q.rewards.skillXp) {
            for (const [slug, amt] of Object.entries(q.rewards.skillXp)) rewSkillXp.push({ slug, amount: String(amt) });
        }

        setForm({
            slug: q.slug,
            title: q.title,
            description: q.description,
            npcSlug: q.npcSlug || '',
            reqItems,
            reqSkills,
            rewItems,
            rewSkillXp,
            rewXp: q.rewards?.xp ? String(q.rewards.xp) : '',
            rewGold: q.rewards?.gold ? String(q.rewards.gold) : '',
            rewRecipes: q.rewards?.recipes || []
        });
        setEditingId(q.slug);
    };

    const handleDelete = async (slug: string) => {
        try {
            const res = await fetch(`${API_URL}/admin/quests/${slug}`, { method: 'DELETE', headers: { Authorization: `Bearer ${userToken}` } });
            if (res.ok) fetchData();
        } catch (e) { ShortLog(e); }
    };

    // Pickers Helpers
    const addReqItem = () => {
        setPickerType('item');
        setPickerCallback(() => (slug: string) => setForm(f => ({ ...f, reqItems: [...f.reqItems, { slug, qty: '1' }] })));
    };
    const addReqSkill = () => {
        setPickerType('skill');
        setPickerCallback(() => (slug: string) => setForm(f => ({ ...f, reqSkills: [...f.reqSkills, { slug, level: '1' }] })));
    };
    const addRewItem = () => {
        setPickerType('item');
        setPickerCallback(() => (slug: string) => setForm(f => ({ ...f, rewItems: [...f.rewItems, { slug, qty: '1' }] })));
    };
    const addRewSkillXp = () => {
        setPickerType('skill');
        setPickerCallback(() => (slug: string) => setForm(f => ({ ...f, rewSkillXp: [...f.rewSkillXp, { slug, amount: '10' }] })));
    };
    const addRewRecipe = () => {
        setPickerType('recipe');
        setPickerCallback(() => (slug: string) => setForm(f => ({ ...f, rewRecipes: [...f.rewRecipes, slug] })));
    };

    return (
        <View className="flex-1">
            <ScrollView className="bg-gray-800 p-4 rounded mb-4" style={{ maxHeight: 500 }}>
                <Text className="text-white font-bold mb-2">{editingId ? 'Edit Quest' : 'New Quest'}</Text>

                <View className="flex-row gap-2">
                    <TextInput className="bg-gray-700 text-white p-2 rounded mb-2 flex-1" placeholder="Slug" placeholderTextColor="#666" value={form.slug} onChangeText={t => setForm({ ...form, slug: t })} editable={!editingId} />
                    <TextInput className="bg-gray-700 text-white p-2 rounded mb-2 flex-1" placeholder="NPC Slug" placeholderTextColor="#666" value={form.npcSlug} onChangeText={t => setForm({ ...form, npcSlug: t })} />
                </View>
                <TextInput className="bg-gray-700 text-white p-2 rounded mb-2" placeholder="Title" placeholderTextColor="#666" value={form.title} onChangeText={t => setForm({ ...form, title: t })} />
                <TextInput className="bg-gray-700 text-white p-2 rounded mb-2" placeholder="Description" placeholderTextColor="#666" value={form.description} onChangeText={t => setForm({ ...form, description: t })} multiline />

                {/* Requirements */}
                <Text className="text-gray-400 text-xs mt-2 mb-1 font-bold">Requirements</Text>
                <View className="bg-gray-700 p-2 rounded">
                    {form.reqItems.map((r, i) => (
                        <View key={`ri-${i}`} className="flex-row items-center mb-1">
                            <Text className="text-white text-xs w-20">Item: {r.slug}</Text>
                            <TextInput className="bg-gray-600 text-white p-1 rounded w-16 text-xs" placeholder="Qty" value={r.qty} onChangeText={t => { const n = [...form.reqItems]; n[i].qty = t; setForm({ ...form, reqItems: n }) }} />
                            <TouchableOpacity onPress={() => setForm({ ...form, reqItems: form.reqItems.filter((_, idx) => idx !== i) })}><Text className="text-red-400 ml-2">X</Text></TouchableOpacity>
                        </View>
                    ))}
                    {form.reqSkills.map((r, i) => (
                        <View key={`rs-${i}`} className="flex-row items-center mb-1">
                            <Text className="text-white text-xs w-20">Skill: {r.slug}</Text>
                            <TextInput className="bg-gray-600 text-white p-1 rounded w-16 text-xs" placeholder="Lvl" value={r.level} onChangeText={t => { const n = [...form.reqSkills]; n[i].level = t; setForm({ ...form, reqSkills: n }) }} />
                            <TouchableOpacity onPress={() => setForm({ ...form, reqSkills: form.reqSkills.filter((_, idx) => idx !== i) })}><Text className="text-red-400 ml-2">X</Text></TouchableOpacity>
                        </View>
                    ))}
                    <View className="flex-row gap-2 mt-1">
                        <TouchableOpacity onPress={addReqItem} className="bg-gray-600 px-2 py-1 rounded"><Text className="text-white text-xs">+ Item</Text></TouchableOpacity>
                        <TouchableOpacity onPress={addReqSkill} className="bg-gray-600 px-2 py-1 rounded"><Text className="text-white text-xs">+ Skill</Text></TouchableOpacity>
                    </View>
                </View>

                {/* Rewards */}
                <Text className="text-gray-400 text-xs mt-2 mb-1 font-bold">Rewards</Text>
                <View className="bg-gray-700 p-2 rounded">
                    <View className="flex-row gap-2 mb-2">
                        <TextInput className="bg-gray-600 text-white p-1 rounded flex-1 text-xs" placeholder="Global XP" placeholderTextColor="#888" value={form.rewXp} onChangeText={t => setForm({ ...form, rewXp: t })} />
                        <TextInput className="bg-gray-600 text-white p-1 rounded flex-1 text-xs" placeholder="Gold" placeholderTextColor="#888" value={form.rewGold} onChangeText={t => setForm({ ...form, rewGold: t })} />
                    </View>

                    {form.rewItems.map((r, i) => (
                        <View key={`rwi-${i}`} className="flex-row items-center mb-1">
                            <Text className="text-white text-xs w-20">Item: {r.slug}</Text>
                            <TextInput className="bg-gray-600 text-white p-1 rounded w-16 text-xs" placeholder="Qty" value={r.qty} onChangeText={t => { const n = [...form.rewItems]; n[i].qty = t; setForm({ ...form, rewItems: n }) }} />
                            <TouchableOpacity onPress={() => setForm({ ...form, rewItems: form.rewItems.filter((_, idx) => idx !== i) })}><Text className="text-red-400 ml-2">X</Text></TouchableOpacity>
                        </View>
                    ))}
                    {form.rewSkillXp.map((r, i) => (
                        <View key={`rws-${i}`} className="flex-row items-center mb-1">
                            <Text className="text-white text-xs w-20">Skill: {r.slug}</Text>
                            <TextInput className="bg-gray-600 text-white p-1 rounded w-16 text-xs" placeholder="XP" value={r.amount} onChangeText={t => { const n = [...form.rewSkillXp]; n[i].amount = t; setForm({ ...form, rewSkillXp: n }) }} />
                            <TouchableOpacity onPress={() => setForm({ ...form, rewSkillXp: form.rewSkillXp.filter((_, idx) => idx !== i) })}><Text className="text-red-400 ml-2">X</Text></TouchableOpacity>
                        </View>
                    ))}
                    {form.rewRecipes.map((slug, i) => (
                        <View key={`rwr-${i}`} className="flex-row items-center mb-1">
                            <Text className="text-white text-xs w-40">Recipe: {slug}</Text>
                            <TouchableOpacity onPress={() => setForm({ ...form, rewRecipes: form.rewRecipes.filter((_, idx) => idx !== i) })}><Text className="text-red-400 ml-2">X</Text></TouchableOpacity>
                        </View>
                    ))}
                    <View className="flex-row gap-2 mt-1">
                        <TouchableOpacity onPress={addRewItem} className="bg-gray-600 px-2 py-1 rounded"><Text className="text-white text-xs">+ Item</Text></TouchableOpacity>
                        <TouchableOpacity onPress={addRewSkillXp} className="bg-gray-600 px-2 py-1 rounded"><Text className="text-white text-xs">+ Skill XP</Text></TouchableOpacity>
                        <TouchableOpacity onPress={addRewRecipe} className="bg-gray-600 px-2 py-1 rounded"><Text className="text-white text-xs">+ Recipe</Text></TouchableOpacity>
                    </View>
                </View>

                <TouchableOpacity onPress={handleSave} className="bg-blue-600 p-2 rounded items-center mt-4"><Text className="text-white font-bold">Save</Text></TouchableOpacity>
                {editingId && <TouchableOpacity onPress={resetForm} className="mt-2 items-center"><Text className="text-gray-400">Cancel</Text></TouchableOpacity>}
            </ScrollView>

            <FlatList
                data={quests}
                keyExtractor={item => item.slug}
                renderItem={({ item }) => (
                    <View className="bg-gray-800 p-3 rounded mb-2 flex-row justify-between items-center">
                        <View className="flex-1">
                            <Text className="text-white font-bold">{item.title}</Text>
                            <Text className="text-gray-500 text-xs">{item.slug} | NPC: {item.npcSlug || 'None'}</Text>
                        </View>
                        <TouchableOpacity onPress={() => handleEdit(item)} className="bg-gray-700 px-3 py-1 rounded mr-2"><Text className="text-blue-400">Edit</Text></TouchableOpacity>
                        <TouchableOpacity onPress={() => handleDelete(item.slug)} className="bg-red-900 px-3 py-1 rounded"><Text className="text-white">Del</Text></TouchableOpacity>
                    </View>
                )}
            />

            {/* Reusing a simple Picker Modal Concept */}
            <Modal visible={pickerType !== null} animationType="fade" transparent>
                <View className="flex-1 bg-black/80 justify-center p-4">
                    <View className="bg-gray-800 rounded-lg max-h-[80%] w-full">
                        <View className="p-4 border-b border-gray-700 flex-row justify-between items-center">
                            <Text className="text-white text-lg font-bold">Select {pickerType === 'item' ? 'Item' : pickerType === 'skill' ? 'Skill' : 'Recipe'}</Text>
                            <TouchableOpacity onPress={() => setPickerType(null)}><Text className="text-blue-400">Close</Text></TouchableOpacity>
                        </View>
                        <FlatList
                            data={pickerType === 'item' ? items : pickerType === 'skill' ? skills : recipes}
                            keyExtractor={i => i.slug}
                            renderItem={({ item }) => (
                                <TouchableOpacity onPress={() => { if (pickerCallback) pickerCallback(item.slug); setPickerType(null); }} className="p-4 border-b border-gray-700">
                                    <Text className="text-white">{item.name} ({item.slug})</Text>
                                </TouchableOpacity>
                            )}
                        />
                    </View>
                </View>
            </Modal>
        </View>
    );
};
const WorkerManager = ({ userToken }: any) => {
    const [workers, setWorkers] = useState<any[]>([]);
    const [skills, setSkills] = useState<any[]>([]);
    const [skillPickerVisible, setSkillPickerVisible] = useState(false);

    const [form, setForm] = useState({
        slug: '',
        name: '',
        level: '1',
        skills: [] as { skillSlug: string, minLevel: string, maxLevel: string }[]
    });
    const [editingId, setEditingId] = useState<string | null>(null);

    const fetchData = async () => {
        try {
            const [wRes, sRes] = await Promise.all([
                fetch(`${API_URL}/admin/workers`, { headers: { Authorization: `Bearer ${userToken}` } }),
                fetch(`${API_URL}/admin/skills`, { headers: { Authorization: `Bearer ${userToken}` } })
            ]);
            if (wRes.ok) setWorkers(await wRes.json());
            if (sRes.ok) setSkills(await sRes.json());
        } catch (e) { console.error(e); }
    };

    useEffect(() => { fetchData(); }, []);

    const handleSave = async () => {
        try {
            const payload = {
                ...form,
                level: parseInt(form.level) || 1,
                skills: form.skills.map(s => ({
                    skillSlug: s.skillSlug,
                    minLevel: parseInt(s.minLevel) || 1,
                    maxLevel: parseInt(s.maxLevel) || 1
                }))
            };

            const url = editingId ? `${API_URL}/admin/workers/${editingId}` : `${API_URL}/admin/workers`;
            const method = editingId ? 'PUT' : 'POST';

            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userToken}` },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                resetForm();
                fetchData();
            } else {
                Alert.alert("Error", "Failed to save");
            }
        } catch (e) { Alert.alert("Error", "Network error"); }
    };

    const resetForm = () => {
        setForm({ slug: '', name: '', level: '1', skills: [] });
        setEditingId(null);
    };

    const handleEdit = (w: any) => {
        setForm({
            slug: w.slug,
            name: w.name,
            level: String(w.level),
            skills: (w.skills || []).map((s: any) => ({
                skillSlug: s.skillSlug,
                minLevel: String(s.minLevel),
                maxLevel: String(s.maxLevel)
            }))
        });
        setEditingId(w.slug);
    };

    const handleDelete = async (slug: string) => {
        Alert.alert("Confirm Delete", `Delete worker ${slug}?`, [
            { text: "Cancel", style: "cancel" },
            {
                text: "Delete", style: "destructive", onPress: async () => {
                    await fetch(`${API_URL}/admin/workers/${slug}`, { method: 'DELETE', headers: { Authorization: `Bearer ${userToken}` } });
                    fetchData();
                }
            }
        ]);
    };

    return (
        <View className="flex-1">
            <FlatList
                data={workers}
                keyExtractor={item => item.slug}
                ListHeaderComponent={
                    <View className="bg-gray-800 p-4 rounded mb-4">
                        <Text className="text-white font-bold mb-2">{editingId ? 'Edit Worker' : 'New Worker Type'}</Text>
                        <TextInput className="bg-gray-700 text-white p-2 rounded mb-2" placeholder="Slug (ID)" placeholderTextColor="#666" value={form.slug} onChangeText={t => setForm({ ...form, slug: t })} editable={!editingId} />
                        <TextInput className="bg-gray-700 text-white p-2 rounded mb-2" placeholder="Name" placeholderTextColor="#666" value={form.name} onChangeText={t => setForm({ ...form, name: t })} />
                        <TextInput className="bg-gray-700 text-white p-2 rounded mb-2" placeholder="Base Level" placeholderTextColor="#666" value={form.level} onChangeText={t => setForm({ ...form, level: t })} keyboardType="numeric" />
                        <TextInput className="bg-gray-700 text-white p-2 rounded mb-2" placeholder="Comfort" placeholderTextColor="#666" value={(form as any).comfort} onChangeText={t => setForm({ ...form, comfort: t } as any)} keyboardType="numeric" />

                        <Text className="text-gray-400 text-xs mb-1 font-bold">Skills</Text>
                        <View className="bg-gray-700 p-2 rounded mb-2">
                            {form.skills.map((s, i) => (
                                <View key={i} className="flex-row items-center mb-1 gap-2">
                                    <Text className="text-white text-xs w-20">{s.skillSlug}</Text>
                                    <TextInput className="bg-gray-600 text-white p-1 rounded w-12 text-xs" placeholder="Min" value={s.minLevel} onChangeText={t => { const n = [...form.skills]; n[i].minLevel = t; setForm({ ...form, skills: n }); }} keyboardType="numeric" />
                                    <TextInput className="bg-gray-600 text-white p-1 rounded w-12 text-xs" placeholder="Max" value={s.maxLevel} onChangeText={t => { const n = [...form.skills]; n[i].maxLevel = t; setForm({ ...form, skills: n }); }} keyboardType="numeric" />
                                    <TouchableOpacity onPress={() => setForm({ ...form, skills: form.skills.filter((_, idx) => idx !== i) })}><Text className="text-red-400">X</Text></TouchableOpacity>
                                </View>
                            ))}
                            <TouchableOpacity onPress={() => setSkillPickerVisible(true)} className="bg-gray-600 p-1 rounded self-start"><Text className="text-white text-xs">+ Skill</Text></TouchableOpacity>
                        </View>

                        <TouchableOpacity onPress={handleSave} className="bg-blue-600 p-2 rounded items-center"><Text className="text-white font-bold">Save</Text></TouchableOpacity>
                        {editingId && <TouchableOpacity onPress={resetForm} className="mt-2 items-center"><Text className="text-gray-400">Cancel</Text></TouchableOpacity>}
                    </View>
                }
                renderItem={({ item }) => (
                    <View className="bg-gray-800 p-3 rounded mb-2 flex-row justify-between items-center">
                        <View className="flex-1">
                            <Text className="text-white font-bold">{item.name}</Text>
                            <Text className="text-gray-500 text-xs">{item.slug} | Lvl {item.level} | Comfort: {item.comfort}</Text>
                            <Text className="text-gray-400 text-xs">Skills: {item.skills?.map((s: any) => `${s.skillSlug} (${s.minLevel}-${s.maxLevel})`).join(', ')}</Text>
                        </View>
                        <View className="flex-row gap-2">
                            <TouchableOpacity onPress={() => handleEdit(item)} className="bg-gray-700 px-3 py-1 rounded"><Text className="text-blue-400">Edit</Text></TouchableOpacity>
                            <TouchableOpacity onPress={() => handleDelete(item.slug)} className="bg-red-900 px-3 py-1 rounded"><Text className="text-white">Del</Text></TouchableOpacity>
                        </View>
                    </View>
                )}
            />

            <Modal visible={skillPickerVisible} animationType="slide" transparent>
                <View className="flex-1 bg-black/80 justify-center p-4">
                    <View className="bg-gray-800 rounded-lg max-h-[80%] w-full">
                        <View className="p-4 border-b border-gray-700 flex-row justify-between items-center">
                            <Text className="text-white text-lg font-bold">Select Skill</Text>
                            <TouchableOpacity onPress={() => setSkillPickerVisible(false)}><Text className="text-blue-400">Close</Text></TouchableOpacity>
                        </View>
                        <FlatList
                            data={skills}
                            keyExtractor={item => item.slug}
                            renderItem={({ item }) => (
                                <TouchableOpacity onPress={() => {
                                    if (!form.skills.find(s => s.skillSlug === item.slug)) {
                                        setForm(f => ({ ...f, skills: [...f.skills, { skillSlug: item.slug, minLevel: '1', maxLevel: '10' }] }));
                                    }
                                    setSkillPickerVisible(false);
                                }} className="p-4 border-b border-gray-700">
                                    <Text className="text-white">{item.name} ({item.slug})</Text>
                                </TouchableOpacity>
                            )}
                        />
                    </View>
                </View>
            </Modal>
        </View>
    );
};

const MapManager = ({ userToken }: any) => {
    const [maps, setMaps] = useState<any[]>([]);
    const [form, setForm] = useState({ slug: '', name: '', imageUrl: '', defaultSpeed: '1.0' });
    const [editingId, setEditingId] = useState<string | null>(null);

    const fetchData = async () => {
        try {
            const res = await fetch(`${API_URL}/admin/maps`, { headers: { Authorization: `Bearer ${userToken}` } });
            if (res.ok) setMaps(await res.json());
        } catch (e) { console.error(e); }
    };

    useEffect(() => { fetchData(); }, []);

    const handleSave = async () => {
        try {
            const url = editingId ? `${API_URL}/admin/maps/${editingId}` : `${API_URL}/admin/maps`;
            const method = editingId ? 'PUT' : 'POST';
            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userToken}` },
                body: JSON.stringify(form)
            });
            if (res.ok) {
                resetForm();
                fetchData();
            } else Alert.alert("Error", "Failed to save");
        } catch (e) { Alert.alert("Error", "Network error"); }
    };

    const resetForm = () => {
        setForm({ slug: '', name: '', imageUrl: '', defaultSpeed: '1.0' });
        setEditingId(null);
    };

    const handleEdit = (m: any) => {
        setForm({ slug: m.slug, name: m.name, imageUrl: m.imageUrl || '', defaultSpeed: String(m.defaultSpeed || 1.0) });
        setEditingId(m.slug);
    };

    const handleDelete = async (slug: string) => {
        Alert.alert("Confirm Delete", `Delete map ${slug}?`, [
            { text: "Cancel", style: "cancel" },
            {
                text: "Delete", style: "destructive", onPress: async () => {
                    await fetch(`${API_URL}/admin/maps/${slug}`, { method: 'DELETE', headers: { Authorization: `Bearer ${userToken}` } });
                    fetchData();
                }
            }
        ]);
    };

    return (
        <View className="flex-1">
            <FlatList
                data={maps}
                keyExtractor={item => item.slug}
                ListHeaderComponent={
                    <View className="bg-gray-800 p-4 rounded mb-4">
                        <Text className="text-white font-bold mb-2">{editingId ? 'Edit Map' : 'New Map'}</Text>
                        <TextInput className="bg-gray-700 text-white p-2 rounded mb-2" placeholder="Slug (ID)" placeholderTextColor="#666" value={form.slug} onChangeText={t => setForm({ ...form, slug: t })} editable={!editingId} />
                        <TextInput className="bg-gray-700 text-white p-2 rounded mb-2" placeholder="Name" placeholderTextColor="#666" value={form.name} onChangeText={t => setForm({ ...form, name: t })} />
                        <TextInput className="bg-gray-700 text-white p-2 rounded mb-2" placeholder="Image URL" placeholderTextColor="#666" value={form.imageUrl} onChangeText={t => setForm({ ...form, imageUrl: t })} />
                        <TextInput className="bg-gray-700 text-white p-2 rounded mb-2" placeholder="Default Speed" placeholderTextColor="#666" value={form.defaultSpeed} onChangeText={t => setForm({ ...form, defaultSpeed: t })} keyboardType="numeric" />

                        <TouchableOpacity onPress={handleSave} className="bg-blue-600 p-2 rounded items-center"><Text className="text-white font-bold">Save</Text></TouchableOpacity>
                        {editingId && <TouchableOpacity onPress={resetForm} className="mt-2 items-center"><Text className="text-gray-400">Cancel</Text></TouchableOpacity>}
                    </View>
                }
                renderItem={({ item }) => (
                    <View className="bg-gray-800 p-3 rounded mb-2 flex-row justify-between items-center">
                        <View className="flex-1">
                            <Text className="text-white font-bold">{item.name}</Text>
                            <Text className="text-gray-500 text-xs">{item.slug} | Speed: {item.defaultSpeed}</Text>
                        </View>
                        <View className="flex-row gap-2">
                            <TouchableOpacity onPress={() => handleEdit(item)} className="bg-gray-700 px-3 py-1 rounded"><Text className="text-blue-400">Edit</Text></TouchableOpacity>
                            <TouchableOpacity onPress={() => handleDelete(item.slug)} className="bg-red-900 px-3 py-1 rounded"><Text className="text-white">Del</Text></TouchableOpacity>
                        </View>
                    </View>
                )}
            />
        </View>
    );
};
