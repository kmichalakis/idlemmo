import React from 'react';
import { View, ImageBackground, PanResponder, Animated, Text } from 'react-native';
import { MapPOI } from './MapPOI';
import { PlayerAvatar } from './PlayerAvatar';
import { getMapCoordinate } from '../../data/mapCoordinates';
import { isLocationBlocked } from '../../data/collisionMap';

type GameMapProps = {
    locations: any[];
    character: any;
    onMove: (x: number, y: number) => void;
    onSelectLocation: (location: any) => void;
    onInvalidMove?: (reason: string) => void;
};

// Map Dimensions (Virtual Pixels or %)
// We use percentages in POIs, so container size matters for scroll.
// Let's make the map large enough to scroll.
const MAP_WIDTH = 3600;
const MAP_HEIGHT = 3600;

export const GameMap: React.FC<GameMapProps> = ({ locations, character, onMove, onSelectLocation, onInvalidMove }) => {
    // Current Character Position
    const charPos = getMapCoordinate(character.mapId || 'town', character.x, character.y);

    // Keep locations in ref to access inside PanResponder without recreating it constantly
    const locationsRef = React.useRef(locations);
    React.useEffect(() => { locationsRef.current = locations; }, [locations]);

    // Pan State
    const pan = React.useRef(new Animated.ValueXY()).current;

    // Explicitly track offset to prevent "snap to zero" glitch on web/native
    const panOffset = React.useRef({ x: 0, y: 0 });

    // Track drag to differentiate between click and pan
    const isDragging = React.useRef(false);

    // Map Centering Logic
    const [layout, setLayout] = React.useState({ width: 0, height: 0 });
    const hasCentered = React.useRef(false);



    React.useEffect(() => {
        if (layout.width > 0 && layout.height > 0 && !hasCentered.current) {
            // Calculate Center
            // Target is Character Position in Pixels
            const targetX = (charPos.x / 100) * MAP_WIDTH;
            const targetY = (charPos.y / 100) * MAP_HEIGHT;

            // Offset to center target in viewport
            const offsetX = (layout.width / 2) - targetX;
            const offsetY = (layout.height / 2) - targetY;

            pan.setValue({ x: offsetX, y: offsetY });
            panOffset.current = { x: offsetX, y: offsetY };

            hasCentered.current = true;
        }
    }, [layout, charPos]);

    // Double Click State
    const lastClickTime = React.useRef<number>(0);
    const lastClickLoc = React.useRef<string | null>(null);
    const clickTimer = React.useRef<NodeJS.Timeout | null>(null);

    const handlePoiPress = (loc: any) => {
        const now = Date.now();
        const DOUBLE_CLICK_DELAY = 500; // 500ms

        if (lastClickLoc.current === loc.id && (now - lastClickTime.current) < DOUBLE_CLICK_DELAY) {
            // DOUBLE CLICK DETECTED
            if (clickTimer.current) clearTimeout(clickTimer.current);
            lastClickLoc.current = null;
            lastClickTime.current = 0;

            // CHECK COLLISION
            // Convert Grid(loc.x) to Percent for collision check
            const pos = getMapCoordinate(character.mapId || 'town', loc.x, loc.y);
            const blockage = isLocationBlocked(character.mapId || 'town', pos.x, pos.y);

            if (blockage) {
                if (onInvalidMove) onInvalidMove(`You cannot travel on ${blockage}.`);
                return;
            }

            // ACTION: Move
            onMove(loc.x, loc.y);
        } else {
            // SINGLE CLICK DETECTED (Wait)
            lastClickTime.current = now;
            lastClickLoc.current = loc.id;

            if (clickTimer.current) clearTimeout(clickTimer.current);
            clickTimer.current = setTimeout(() => {
                lastClickLoc.current = null;
                lastClickTime.current = 0;
                onSelectLocation(loc);
            }, DOUBLE_CLICK_DELAY);
        }
    };

    const panResponder = React.useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onMoveShouldSetPanResponder: () => true,

            onPanResponderGrant: (evt, gestureState) => {
                // Restore offset from reliable ref
                pan.setOffset({
                    x: panOffset.current.x,
                    y: panOffset.current.y
                });
                pan.setValue({ x: 0, y: 0 });
                isDragging.current = false;
            },

            onPanResponderMove: (evt, gestureState) => {
                // Manually check distance to set dragging flag
                if (!isDragging.current) {
                    const dist = Math.sqrt(gestureState.dx * gestureState.dx + gestureState.dy * gestureState.dy);
                    if (dist > 10) {
                        isDragging.current = true;
                    }
                }
                return Animated.event(
                    [null, { dx: pan.x, dy: pan.y }],
                    { useNativeDriver: false }
                )(evt, gestureState);
            },

            onPanResponderRelease: (evt, gestureState) => {
                pan.flattenOffset();

                // Update Safe Offset via stopAnimation (guaranteed value read)
                pan.x.stopAnimation(value => panOffset.current.x = value);
                pan.y.stopAnimation(value => panOffset.current.y = value);

                // If NOT dragging, it is a click
                if (!isDragging.current) {
                    let x = evt.nativeEvent.locationX;
                    let y = evt.nativeEvent.locationY;

                    if (x === undefined && (evt.nativeEvent as any).offsetX !== undefined) {
                        x = (evt.nativeEvent as any).offsetX;
                        y = (evt.nativeEvent as any).offsetY;
                    }
                    if (x === undefined && (evt.nativeEvent as any).layerX !== undefined) {
                        x = (evt.nativeEvent as any).layerX;
                        y = (evt.nativeEvent as any).layerY;
                    }

                    if (x !== undefined && y !== undefined) {
                        const xPercent = (x / MAP_WIDTH) * 100;
                        const yPercent = (y / MAP_HEIGHT) * 100;

                        // HIT TEST: Check if we clicked on a POI
                        const HIT_TOLERANCE = 1.0;
                        const clickedPoi = locationsRef.current.find(loc => {
                            const pos = getMapCoordinate(loc.mapId, loc.x, loc.y);
                            return Math.abs(pos.x - xPercent) < HIT_TOLERANCE && Math.abs(pos.y - yPercent) < HIT_TOLERANCE;
                        });

                        if (clickedPoi) {
                            // Handled by MapPOI onPress -> Ignore here
                            return;
                        }

                        // Ground Click -> Move
                        // CHECK COLLISION
                        const blockage = isLocationBlocked(character.mapId || 'town', xPercent, yPercent);



                        if (blockage) {
                            if (onInvalidMove) onInvalidMove(`You cannot travel on ${blockage}.`);
                            return;
                        }

                        const gridX = (xPercent - 50) / 5;
                        const gridY = (50 - yPercent) / 5;
                        onMove(gridX, gridY);
                    }
                }
            }
        })
    ).current;

    return (
        <View
            className="flex-1 bg-black overflow-hidden relative"
            onLayout={(e) => setLayout(e.nativeEvent.layout)}
        >
            <Animated.View
                style={{
                    width: MAP_WIDTH,
                    height: MAP_HEIGHT,
                    transform: [{ translateX: pan.x }, { translateY: pan.y }]
                }}
                {...panResponder.panHandlers}
            >
                <ImageBackground
                    source={character.mapId === 'town' ? require('../../../assets/map_town.jpg') : require('../../../assets/map_background.jpg')}
                    style={{ width: MAP_WIDTH, height: MAP_HEIGHT }}
                    resizeMode="cover"
                >
                    {locations.map((loc) => {
                        const pos = getMapCoordinate(loc.mapId, loc.x, loc.y);
                        const isHere = character.mapId === loc.mapId && character.x === loc.x && character.y === loc.y;
                        const isVisited = character.visitedLocationIds?.includes(loc.id) || false;

                        const resources = [];
                        if (loc.resourceType) resources.push(loc.resourceType);
                        if (loc.secondaryResourceType) resources.push(loc.secondaryResourceType);
                        if (loc.tertiaryResourceType) resources.push(loc.tertiaryResourceType);

                        return (
                            <MapPOI
                                key={loc.id}
                                x={(pos.x / 100) * 100}
                                y={pos.y}
                                name={loc.name}
                                type={loc.type}
                                onPress={() => handlePoiPress(loc)}
                                isActive={isHere}
                                isVisited={isVisited}
                                resources={resources}
                            />
                        );
                    })}
                    <PlayerAvatar
                        x={charPos.x}
                        y={charPos.y}
                        movementSpeed={(character.movementSpeed || 1.0) * (character.mapId === 'town' ? 3.0 : 1.0)}
                    />
                </ImageBackground>
            </Animated.View>


        </View>
    );
};
