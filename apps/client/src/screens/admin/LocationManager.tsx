import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, Modal, Alert, FlatList } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { AdminMap } from './AdminMap';

// Types
type Location = {
    id: string;
    mapId: string;
    name: string;
    x: number;
    y: number;
    type: string; // wild, town, resource, dungeon
    level: number;
    description?: string;
    resourceType?: string;
    minYield?: number;
    maxYield?: number;
    cooldown?: number;
    // Actions
    portalMapId?: string;
    portalX?: number;
    portalY?: number;
    craftingStation?: string;
    dungeonSlug?: string;
    shopSlug?: string;
    shopSlug?: string;
    hireableWorkerSlugs?: string[];
    enemies?: any[]; // LocationEnemy[]
};

export const LocationManager: React.FC = () => {
    const { userToken } = useAuth();
    const [locations, setLocations] = useState<Location[]>([]);
    const [shops, setShops] = useState<any[]>([]);
    const [workerDefs, setWorkerDefs] = useState<any[]>([]);
    const [allEnemies, setAllEnemies] = useState<any[]>([]); // For picker
    const [mapId, setMapId] = useState('world_map');
    const [loading, setLoading] = useState(false);

    // Modal State
    const [modalVisible, setModalVisible] = useState(false);
    const [editingLocation, setEditingLocation] = useState<Location | null>(null);
    const [enemyPickerVisible, setEnemyPickerVisible] = useState(false);

    // Form State
    const [formName, setFormName] = useState('');
    const [formX, setFormX] = useState('0');
    const [formY, setFormY] = useState('0');
    const [formType, setFormType] = useState('wild');
    const [formLevel, setFormLevel] = useState('1');
    const [formDesc, setFormDesc] = useState('');

    // Resources
    const [formRes, setFormRes] = useState('');

    // Actions
    const [formPortalMap, setFormPortalMap] = useState('');
    const [formPortalX, setFormPortalX] = useState('');
    const [formPortalY, setFormPortalY] = useState('');

    const [formCrafting, setFormCrafting] = useState('');
    const [formDungeon, setFormDungeon] = useState('');
    const [formShop, setFormShop] = useState('');

    // Enemies
    // Enemies
    const [formEnemies, setFormEnemies] = useState<{ enemyId: string, slug: string, spawnRate: string }[]>([]);

    // Workers
    const [formHireableWorkers, setFormHireableWorkers] = useState<string[]>([]);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [locRes, enemyRes] = await Promise.all([
                fetch(`http://localhost:3000/admin/locations?mapId=${mapId}`, { headers: { 'Authorization': `Bearer ${userToken}` } }),
                fetch(`http://localhost:3000/admin/enemies`, { headers: { 'Authorization': `Bearer ${userToken}` } })
            ]);

            if (locRes.ok) setLocations(await locRes.json());
            if (enemyRes.ok) setAllEnemies(await enemyRes.json());
            const shopRes = await fetch(`http://localhost:3000/admin/shops`, { headers: { 'Authorization': `Bearer ${userToken}` } });
            if (shopRes.ok) setShops(await shopRes.json());
            const workerRes = await fetch(`http://localhost:3000/admin/workers`, { headers: { 'Authorization': `Bearer ${userToken}` } });
            if (workerRes.ok) setWorkerDefs(await workerRes.json());
        } catch (e) { console.error(e); } finally { setLoading(false); }
    };

    useEffect(() => { fetchData(); }, [mapId, userToken]);

    const handleMapClick = (x: number, y: number) => {
        // Prepare new location form
        setEditingLocation(null);
        resetForm();
        setFormName(`New Location at ${Math.round(x)},${Math.round(y)}`);
        setFormX(String(x));
        setFormY(String(y));
        setModalVisible(true);
    };

    const handleLocationClick = (loc: Location) => {
        setEditingLocation(loc);
        setFormName(loc.name);
        setFormX(String(loc.x));
        setFormY(String(loc.y));
        setFormType(loc.type);
        setFormLevel(String(loc.level));
        setFormDesc(loc.description || '');
        setFormRes(loc.resourceType || '');

        // Actions
        setFormPortalMap(loc.portalMapId || '');
        setFormPortalX(loc.portalX ? String(loc.portalX) : '');
        setFormPortalY(loc.portalY ? String(loc.portalY) : '');
        setFormCrafting(loc.craftingStation || '');
        setFormDungeon(loc.dungeonSlug || '');
        setFormDungeon(loc.dungeonSlug || '');
        setFormShop(loc.shopSlug || '');
        setFormHireableWorkers(loc.hireableWorkerSlugs && Array.isArray(loc.hireableWorkerSlugs) ? loc.hireableWorkerSlugs as string[] : []);

        // Enemies map to local state
        const mappedEnemies = (loc.enemies || []).map((e: any) => ({
            enemyId: e.enemyId,
            slug: e.enemy?.slug || '?',
            spawnRate: String(e.spawnRate)
        }));
        setFormEnemies(mappedEnemies);

        setModalVisible(true);
    };

    const resetForm = () => {
        setFormName(''); setFormX('0'); setFormY('0'); setFormType('wild'); setFormLevel('1');
        setFormDesc(''); setFormRes('');
        setFormPortalMap(''); setFormPortalX(''); setFormPortalY('');
        setFormCrafting(''); setFormDungeon(''); setFormShop('');
        setFormCrafting(''); setFormDungeon(''); setFormShop('');
        setFormEnemies([]);
        setFormHireableWorkers([]);
    };

    const handleSave = async () => {
        try {
            const xVal = parseFloat(formX);
            const yVal = parseFloat(formY);
            const levelVal = parseInt(formLevel);

            if (isNaN(xVal) || isNaN(yVal)) return Alert.alert("Error", "X and Y must be valid numbers");

            const body = {
                name: formName,
                mapId: mapId,
                x: xVal,
                y: yVal,
                type: formType,
                level: levelVal,
                description: formDesc,
                resourceType: formRes || null,
                minYield: editingLocation?.minYield,
                maxYield: editingLocation?.maxYield,
                cooldown: editingLocation?.cooldown,
                // Actions
                portalMapId: formPortalMap || null,
                portalX: formPortalX ? parseFloat(formPortalX) : undefined,
                portalY: formPortalY ? parseFloat(formPortalY) : undefined,
                craftingStation: formCrafting || null,
                dungeonSlug: formDungeon || null,
                shopSlug: formShop || null,
                // Enemies
                // Enemies
                enemies: formEnemies,
                hireableWorkerSlugs: formHireableWorkers.length > 0 ? formHireableWorkers : null
            };

            let url = 'http://localhost:3000/admin/locations';
            let method = 'POST';

            if (editingLocation) {
                url += `/${editingLocation.id}`;
                method = 'PUT';
            }

            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userToken}` },
                body: JSON.stringify(body)
            });

            if (res.ok) {
                setModalVisible(false);
                fetchData();
            } else {
                const err = await res.json();
                Alert.alert('Error', err.error || 'Failed to save');
            }
        } catch (e) { Alert.alert('Error', 'Network error'); }
    };

    const handleDelete = async () => {
        if (!editingLocation) return;
        Alert.alert('Delete', 'Are you sure?', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Delete', style: 'destructive',
                onPress: async () => {
                    const res = await fetch(`http://localhost:3000/admin/locations/${editingLocation.id}`, {
                        method: 'DELETE',
                        headers: { 'Authorization': `Bearer ${userToken}` }
                    });
                    if (res.ok) { setModalVisible(false); fetchData(); }
                }
            }
        ]);
    };

    const addEnemy = (enemy: any) => {
        if (formEnemies.some(e => e.enemyId === enemy.id)) return;
        setFormEnemies([...formEnemies, { enemyId: enemy.id, slug: enemy.slug, spawnRate: '0.1' }]);
        setEnemyPickerVisible(false);
    };

    return (
        <View style={{ flex: 1, backgroundColor: '#1a1a1a' }}>
            <View style={{ padding: 10, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderColor: '#333' }}>
                <Text style={{ color: 'white', marginRight: 10 }}>Map ID:</Text>
                <TextInput style={{ flex: 1, backgroundColor: '#333', color: 'white', padding: 8, borderRadius: 4 }} value={mapId} onChangeText={setMapId} />
                <TouchableOpacity onPress={fetchData} style={{ marginLeft: 10, padding: 8, backgroundColor: '#444', borderRadius: 4 }}>
                    <Text style={{ color: 'white' }}>Refresh</Text>
                </TouchableOpacity>
            </View>

            <AdminMap mapId={mapId} locations={locations} onMapClick={handleMapClick} onLocationClick={handleLocationClick} />

            <Modal visible={modalVisible} animationType="slide" transparent>
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.8)' }}>
                    <View style={{ width: '90%', maxWidth: 500, backgroundColor: '#222', padding: 20, borderRadius: 8 }}>
                        <Text style={{ color: 'white', fontSize: 20, marginBottom: 15 }}>{editingLocation ? 'Edit Location' : 'New Location'}</Text>

                        <ScrollView style={{ maxHeight: 500 }}>
                            <Text style={{ color: '#aaa', marginTop: 5 }}>Name</Text>
                            <TextInput style={styles.input} value={formName} onChangeText={setFormName} />

                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 5 }}>
                                <View style={{ width: '48%' }}>
                                    <Text style={{ color: '#aaa' }}>X (%)</Text>
                                    <TextInput style={styles.input} value={formX} onChangeText={setFormX} keyboardType="numeric" />
                                </View>
                                <View style={{ width: '48%' }}>
                                    <Text style={{ color: '#aaa' }}>Y (%)</Text>
                                    <TextInput style={styles.input} value={formY} onChangeText={setFormY} keyboardType="numeric" />
                                </View>
                            </View>

                            <Text style={{ color: '#aaa', marginTop: 5 }}>Type (wild, town, resource, dungeon)</Text>
                            <TextInput style={styles.input} value={formType} onChangeText={setFormType} />

                            <Text style={{ color: '#aaa', marginTop: 5 }}>Level</Text>
                            <TextInput style={styles.input} value={formLevel} onChangeText={setFormLevel} keyboardType="numeric" />

                            <Text style={{ color: '#aaa', marginTop: 5 }}>Description</Text>
                            <TextInput style={{ ...styles.input, height: 60 }} value={formDesc} onChangeText={setFormDesc} multiline />

                            {/* --- ACTIONS SECTIONS --- */}
                            <Text style={styles.sectionHeader}>Resource</Text>
                            <TextInput style={styles.input} placeholder="Resource Slug" placeholderTextColor="#666" value={formRes} onChangeText={setFormRes} />

                            {/* Detailed Resource Props */}
                            <View style={{ flexDirection: 'row', gap: 10 }}>
                                <View style={{ flex: 1 }}>
                                    <Text style={{ color: '#aaa', fontSize: 10 }}>Min Yield</Text>
                                    <TextInput style={styles.input} placeholder="1" placeholderTextColor="#666" value={String(editingLocation?.minYield || 1)} onChangeText={t => setEditingLocation(prev => prev ? { ...prev, minYield: parseInt(t) || 0 } : null)} keyboardType="numeric" />
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={{ color: '#aaa', fontSize: 10 }}>Max Yield</Text>
                                    <TextInput style={styles.input} placeholder="1" placeholderTextColor="#666" value={String(editingLocation?.maxYield || 1)} onChangeText={t => setEditingLocation(prev => prev ? { ...prev, maxYield: parseInt(t) || 0 } : null)} keyboardType="numeric" />
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={{ color: '#aaa', fontSize: 10 }}>Cooldown (s)</Text>
                                    <TextInput style={styles.input} placeholder="300" placeholderTextColor="#666" value={String(editingLocation?.cooldown || 300)} onChangeText={t => setEditingLocation(prev => prev ? { ...prev, cooldown: parseInt(t) || 0 } : null)} keyboardType="numeric" />
                                </View>
                            </View>

                            <Text style={styles.sectionHeader}>Enemies (Spawn)</Text>
                            <View style={{ backgroundColor: '#333', borderRadius: 4, padding: 5, marginBottom: 5 }}>
                                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 }}>
                                    <Text style={{ color: '#aaa', fontSize: 12 }}>Total Spawn Rate:</Text>
                                    <Text style={{
                                        color: formEnemies.reduce((sum, e) => sum + parseFloat(e.spawnRate || '0'), 0) === 1 ? '#4ade80' : '#f87171',
                                        fontWeight: 'bold'
                                    }}>
                                        {(formEnemies.reduce((sum, e) => sum + parseFloat(e.spawnRate || '0'), 0) * 100).toFixed(0)}%
                                    </Text>
                                </View>
                                {formEnemies.map((fe, i) => (
                                    <View key={fe.enemyId} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 5, borderBottomWidth: 1, borderColor: '#444', paddingBottom: 5 }}>
                                        <Text style={{ color: 'white', flex: 2, fontSize: 12 }}>{fe.slug}</Text>
                                        <TextInput
                                            style={{ backgroundColor: '#222', color: 'white', padding: 5, borderRadius: 4, flex: 1, fontSize: 12, marginRight: 5 }}
                                            value={fe.spawnRate}
                                            onChangeText={t => { const n = [...formEnemies]; n[i].spawnRate = t; setFormEnemies(n); }}
                                            keyboardType="numeric"
                                            placeholder="%"
                                        />
                                        <TouchableOpacity onPress={() => setFormEnemies(formEnemies.filter((_, idx) => idx !== i))}><Text style={{ color: '#ef4444' }}>X</Text></TouchableOpacity>
                                    </View>
                                ))}
                                <TouchableOpacity onPress={() => setEnemyPickerVisible(true)} style={{ padding: 5, backgroundColor: '#444', borderRadius: 4, alignItems: 'center' }}>
                                    <Text style={{ color: 'white', fontSize: 12 }}>+ Add Enemy</Text>
                                </TouchableOpacity>
                            </View>

                            <Text style={styles.sectionHeader}>Portal (Move to)</Text>
                            <TextInput style={styles.input} placeholder="Target Map ID" placeholderTextColor="#666" value={formPortalMap} onChangeText={setFormPortalMap} />
                            <View style={{ flexDirection: 'row', gap: 10 }}>
                                <TextInput style={{ ...styles.input, flex: 1 }} placeholder="Target X" placeholderTextColor="#666" value={formPortalX} onChangeText={setFormPortalX} keyboardType="numeric" />
                                <TextInput style={{ ...styles.input, flex: 1 }} placeholder="Target Y" placeholderTextColor="#666" value={formPortalY} onChangeText={setFormPortalY} keyboardType="numeric" />
                            </View>

                            <Text style={styles.sectionHeader}>Crafting Station</Text>
                            <TextInput style={styles.input} placeholder="Station Slug (e.g. workbench)" placeholderTextColor="#666" value={formCrafting} onChangeText={setFormCrafting} />

                            <Text style={styles.sectionHeader}>Dungeon Entrance</Text>
                            <TextInput style={styles.input} placeholder="Dungeon Slug" placeholderTextColor="#666" value={formDungeon} onChangeText={setFormDungeon} />

                            <Text style={styles.sectionHeader}>Shop</Text>
                            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>
                                <TouchableOpacity onPress={() => setFormShop('')} style={{ padding: 5, backgroundColor: formShop === '' ? '#3b82f6' : '#333', borderRadius: 4 }}>
                                    <Text style={{ color: 'white' }}>None</Text>
                                </TouchableOpacity>
                                {shops.map(s => (
                                    <TouchableOpacity key={s.slug} onPress={() => setFormShop(s.slug)} style={{ padding: 5, backgroundColor: formShop === s.slug ? '#3b82f6' : '#333', borderRadius: 4 }}>
                                        <Text style={{ color: 'white' }}>{s.name}</Text>
                                    </TouchableOpacity>
                                ))}
                            </View>

                            <Text style={styles.sectionHeader}>Hireable Workers (Inn)</Text>
                            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>
                                {workerDefs.map(w => {
                                    const isSelected = formHireableWorkers.includes(w.slug);
                                    return (
                                        <TouchableOpacity
                                            key={w.slug}
                                            onPress={() => {
                                                if (isSelected) setFormHireableWorkers(prev => prev.filter(slug => slug !== w.slug));
                                                else setFormHireableWorkers(prev => [...prev, w.slug]);
                                            }}
                                            style={{ padding: 5, backgroundColor: isSelected ? '#3b82f6' : '#333', borderRadius: 4 }}
                                        >
                                            <Text style={{ color: 'white' }}>{w.name}</Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>

                        </ScrollView>

                        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 20, gap: 10 }}>
                            {editingLocation && (
                                <TouchableOpacity onPress={handleDelete} style={{ padding: 10, backgroundColor: 'red', borderRadius: 4, marginRight: 'auto' }}>
                                    <Text style={{ color: 'white' }}>Delete</Text>
                                </TouchableOpacity>
                            )}
                            <TouchableOpacity onPress={() => setModalVisible(false)} style={{ padding: 10, backgroundColor: '#555', borderRadius: 4 }}>
                                <Text style={{ color: 'white' }}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity onPress={handleSave} style={{ padding: 10, backgroundColor: '#3b82f6', borderRadius: 4 }}>
                                <Text style={{ color: 'white' }}>Save</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            <Modal visible={enemyPickerVisible} animationType="fade" transparent>
                <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.9)', justifyContent: 'center', padding: 20 }}>
                    <View style={{ backgroundColor: '#222', borderRadius: 8, maxHeight: '80%' }}>
                        <View style={{ padding: 15, borderBottomWidth: 1, borderColor: '#444', flexDirection: 'row', justifyContent: 'space-between' }}>
                            <Text style={{ color: 'white', fontWeight: 'bold' }}>Select Enemy</Text>
                            <TouchableOpacity onPress={() => setEnemyPickerVisible(false)}><Text style={{ color: '#3b82f6' }}>Close</Text></TouchableOpacity>
                        </View>
                        <FlatList
                            data={allEnemies}
                            keyExtractor={item => item.slug}
                            initialNumToRender={20}
                            renderItem={({ item }) => (
                                <TouchableOpacity onPress={() => addEnemy(item)} style={{ padding: 15, borderBottomWidth: 1, borderColor: '#333' }}>
                                    <Text style={{ color: 'white', fontWeight: 'bold' }}>{item.name}</Text>
                                    <Text style={{ color: '#888', fontSize: 12 }}>{item.slug} (Lvl {item.level})</Text>
                                </TouchableOpacity>
                            )}
                        />
                    </View>
                </View>
            </Modal>
        </View>
    );
};

const styles = {
    input: { backgroundColor: '#333', color: 'white', padding: 8, borderRadius: 4, marginBottom: 5 },
    sectionHeader: { color: '#4ade80', marginTop: 15, marginBottom: 5, fontWeight: 'bold' as 'bold', fontSize: 12, textTransform: 'uppercase' as 'uppercase' }
};
