const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  // Clear existing if needed, or just upsert

  // Clear map locations first to avoid duplicates
  await prisma.locationNpc.deleteMany({});
  await prisma.locationEnemy.deleteMany({});
  await prisma.location.deleteMany({});

  // --- World Map Locations ---
  const town = await prisma.location.create({
    data: {
      mapId: 'world_map',
      name: 'Town Center',
      description: 'A bustling hub of trade and rest.',
      type: 'town',
      x: 0,
      y: 0,
    },
  });

  // Woodcutting Spots
  await prisma.location.create({
    data: {
      mapId: 'world_map',
      name: 'Oak Forest',
      description: 'Standard Oak Trees.',
      type: 'resource',
      x: 1, y: 0,
      resourceType: 'oak_wood',
      skillRequired: { woodcutting: 1 },
      minYield: 1, maxYield: 3,
      cooldown: 120
    },
  });

  await prisma.location.create({
    data: {
      mapId: 'world_map',
      name: 'Pine Grove',
      description: 'Tall Pine Trees. Requires Skill 2.',
      type: 'resource',
      x: 2, y: 0,
      resourceType: 'pine_wood',
      skillRequired: { woodcutting: 2 },
      minYield: 1, maxYield: 2
    },
  });

  await prisma.location.create({
    data: {
      mapId: 'world_map',
      name: 'Ancient Yews',
      description: 'Magical Yew Trees. Requires Skill 5.',
      type: 'resource',
      x: 3, y: 0,
      resourceType: 'yew_wood',
      skillRequired: { woodcutting: 5 },
      minYield: 1, maxYield: 2
    },
  });

  // Mining Spots
  await prisma.location.create({
    data: {
      mapId: 'world_map',
      name: 'Copper Mine',
      description: 'Surface copper deposits.',
      type: 'resource',
      x: 0, y: 1,
      resourceType: 'copper_ore',
      skillRequired: { mining: 1 },
      minYield: 1, maxYield: 3
    },
  });

  await prisma.location.create({
    data: {
      mapId: 'world_map',
      name: 'Iron Pit',
      description: 'Deep iron veins. Requires Skill 2.',
      type: 'resource',
      x: 0, y: 2,
      resourceType: 'iron_ore',
      skillRequired: { mining: 2 },
      minYield: 1, maxYield: 2
    },
  });

  await prisma.location.create({
    data: {
      mapId: 'world_map',
      name: 'Gold Vault',
      description: 'Rare gold deposits. Requires Skill 5.',
      type: 'resource',
      x: 0, y: 3,
      resourceType: 'gold_ore',
      skillRequired: { mining: 5 },
      minYield: 1, maxYield: 1
    },
  });

  // Stonequarry Spots
  await prisma.location.create({
    data: {
      mapId: 'world_map',
      name: 'Slate Quarry',
      description: 'Layered slate rocks.',
      type: 'resource',
      x: 1, y: 2,
      resourceType: 'slate',
      skillRequired: { stonequarry: 1 },
      minYield: 1, maxYield: 3,
      secondaryResourceType: 'emerald',
      secondaryResourceChance: 0.1
    },
  });

  await prisma.location.create({
    data: {
      mapId: 'world_map',
      name: 'Sandstone Quarry',
      description: 'Soft sandstone. Requires Skill 3.',
      type: 'resource',
      x: 2, y: 2,
      resourceType: 'sandstone',
      skillRequired: { stonequarry: 3 },
      minYield: 1, maxYield: 3,
      secondaryResourceType: 'emerald',
      secondaryResourceChance: 0.1
    },
  });

  await prisma.location.create({
    data: {
      mapId: 'world_map',
      name: 'Shale Quarry',
      description: 'Brittle shale. Requires Skill 5.',
      type: 'resource',
      x: 3, y: 2,
      resourceType: 'shale',
      skillRequired: { stonequarry: 5 },
      minYield: 1, maxYield: 3,
      secondaryResourceType: 'emerald',
      secondaryResourceChance: 0.1
    },
  });

  // Enemy Locations
  await prisma.location.create({
    data: {
      mapId: 'world_map',
      name: 'Wilderness Clearing',
      description: 'A grassy clearing. Watch for chickens.',
      type: 'wilderness',
      x: 1, y: 1
    }
  });

  await prisma.location.create({
    data: {
      mapId: 'world_map',
      name: 'Damp Cave',
      description: 'Dark and smelly.',
      type: 'wilderness',
      x: -1, y: 0
    }
  });

  // --- Items ---
  const items = [
    { slug: 'oak_wood', name: 'Oak Wood', type: 'resource', price: 1 },
    { slug: 'pine_wood', name: 'Pine Wood', type: 'resource', price: 3 },
    { slug: 'yew_wood', name: 'Yew Wood', type: 'resource', price: 10 },
    { slug: 'copper_ore', name: 'Copper Ore', type: 'resource', price: 2 },
    { slug: 'iron_ore', name: 'Iron Ore', type: 'resource', price: 5 },
    { slug: 'gold_ore', name: 'Gold Ore', type: 'resource', price: 15 },
    { slug: 'rusty_axe', name: 'Rusty Axe', type: 'equipment', price: 5, slot: 'tool', stats: { woodcutting: 1 } },
    { slug: 'rusty_pickaxe', name: 'Rusty Pickaxe', type: 'equipment', price: 5, slot: 'tool', stats: { mining: 1 } },
    { slug: 'tiny_woodcutting_potion', name: 'Tiny Wood Potion', type: 'consumable', price: 5, stats: { xp: 100, skill: 'woodcutting' } },
    { slug: 'tiny_mining_potion', name: 'Tiny Mine Potion', type: 'consumable', price: 5, stats: { xp: 100, skill: 'mining' } },
    { slug: 'small_woodcutting_potion', name: 'Small Wood Potion', type: 'consumable', price: 20, stats: { xp: 500, skill: 'woodcutting' } },
    { slug: 'small_mining_potion', name: 'Small Mine Potion', type: 'consumable', price: 20, stats: { xp: 500, skill: 'mining' } },
    { slug: 'tiny_attack_potion', name: 'Tiny Attack Potion', type: 'potion', price: 10, stats: { buff: { stat: 'attack', val: 1, duration: 5 } } },
    { slug: 'tiny_defense_potion', name: 'Tiny Defense Potion', type: 'potion', price: 10, stats: { buff: { stat: 'defense', val: 1, duration: 5 } } },
    { slug: 'feather', name: 'Feather', type: 'resource', price: 1 },
    { slug: 'slate', name: 'Slate', type: 'resource', price: 2 },
    { slug: 'sandstone', name: 'Sandstone', type: 'resource', price: 4 },
    { slug: 'shale', name: 'Shale', type: 'resource', price: 8 },
    { slug: 'emerald', name: 'Emerald', type: 'gem', price: 50 },

    // Construction Materials
    { slug: 'copper_nail', name: 'Copper Nail', type: 'resource', price: 1 },
    { slug: 'iron_nail', name: 'Iron Nail', type: 'resource', price: 2 },
    { slug: 'oak_plank', name: 'Oak Plank', type: 'resource', price: 10 },
    { slug: 'pine_plank', name: 'Pine Plank', type: 'resource', price: 20 },
    { slug: 'slate_wall', name: 'Slate Wall', type: 'resource', price: 10 },
    { slug: 'sandstone_wall', name: 'Sandstone Wall', type: 'resource', price: 20 },

    // Battle Gear
    { slug: 'rusty_sword', name: 'Rusty Sword', type: 'equipment', price: 5, slot: 'right_hand', stats: { attack: 2 } },
    { slug: 'rusty_shield', name: 'Rusty Shield', type: 'equipment', price: 5, slot: 'left_hand', stats: { defense: 2 } },

    // Clothes
    { slug: 'worn_tunic', name: 'Worn Tunic', type: 'equipment', price: 10, slot: 'chest', stats: { defense: 1, vitality: 1 } },
    { slug: 'worn_hat', name: 'Worn Hat', type: 'equipment', price: 10, slot: 'head', stats: { luck: 1 } },
    { slug: 'worn_sandal', name: 'Worn Sandal', type: 'equipment', price: 10, slot: 'feet', stats: { speed: 1 } },
    // Accessories
    { slug: 'silver_ring', name: 'Silver Ring', type: 'equipment', price: 50, slot: 'ring', stats: { attack: 1 } },
    { slug: 'gold_necklace', name: 'Gold Necklace', type: 'equipment', price: 100, slot: 'necklace', stats: { luck: 2 } },
    { slug: 'emerald_pendant', name: 'Emerald Pendant', type: 'equipment', price: 150, slot: 'pendant', stats: { defense: 1, vitality: 1 } },
    // Jeweler Items
    { slug: 'ring_of_valor', name: 'Ring of Valor', type: 'equipment', price: 500, slot: 'ring', stats: { attack: 1, defense: 1 } },
    { slug: 'pendant_of_skill', name: 'Pendant of Skill', type: 'equipment', price: 500, slot: 'pendant', stats: { woodcutting: 1, mining: 1 } },
    { slug: 'necklace_of_luck', name: 'Necklace of Luck', type: 'equipment', price: 500, slot: 'necklace', stats: { luck: 2 } },
    // Special
    { slug: 'timewarp', name: 'Timewarp', type: 'consumable', price: 10, stats: { effect: 'timewarp', value: 300 } },
    { slug: 'special_timewarp_4h', name: 'Special Timewarp (4h)', type: 'consumable', price: 1, stats: { effect: 'timewarp', value: 14400 } }
  ];

  for (const i of items) {
    await prisma.item.upsert({
      where: { slug: i.slug },
      update: {},
      create: i
    });
  }

  // --- Quests ---
  const q1 = await prisma.quest.upsert({
    where: { slug: 'smith_request' },
    update: {},
    create: {
      slug: 'smith_request',
      title: "The Smith's Request",
      description: "Bring me 1 Oak Wood and 1 Copper Ore.",
      requirements: { oak_wood: 1, copper_ore: 1 },
      rewards: { gold: 50, xp: 10 },
      prerequisiteSlug: null
    }
  });

  const q2 = await prisma.quest.upsert({
    where: { slug: 'smith_big_order' },
    update: { prerequisiteSlug: 'smith_request' },
    create: {
      slug: 'smith_big_order',
      title: "The Smith's Big Order",
      description: "Bring 20 Oak and 20 Copper!",
      requirements: { oak_wood: 20, copper_ore: 20 },
      rewards: { gold: 500, xp: 500 },
      prerequisiteSlug: 'smith_request'
    }
  });

  const q3 = await prisma.quest.upsert({
    where: { slug: 'feather_collection' },
    update: {
      title: "Feather Collection",
      description: "My birds are molting, but I need more! Bring 10 Feathers.",
      requirements: { feather: 10 },
      rewards: { gold: 10, xp: 50 },
      prerequisiteSlug: null
    },
    create: {
      slug: 'feather_collection',
      title: "Feather Collection",
      description: "My birds are molting, but I need more! Bring 10 Feathers.",
      requirements: { feather: 10 },
      rewards: { gold: 10, xp: 50 },
      prerequisiteSlug: null
    }
  });



  const q4 = await prisma.quest.upsert({
    where: { slug: 'jokers_gift' },
    update: {
      title: "Joker's Gift",
      description: "Why so serious? Have some gold!",
      requirements: {},
      rewards: { gold: 1000 },
      prerequisiteSlug: null
    },
    create: {
      slug: 'jokers_gift',
      title: "Joker's Gift",
      description: "Why so serious? Have some gold!",
      requirements: {},
      rewards: { gold: 1000 },
      prerequisiteSlug: null
    }
  });

  const qDrunk = await prisma.quest.upsert({
    where: { slug: 'drunk_secret' },
    update: {
      title: "The Drunk's Secret",
      description: "Hic! *burp* Spare a coin for a secret?",
      requirements: { gold: 1 },
      rewards: { xp: 10, recipes: ['copper_nail', 'oak_plank', 'slate_wall'] },
      prerequisiteSlug: null
    },
    create: {
      slug: 'drunk_secret',
      title: "The Drunk's Secret",
      description: "Hic! *burp* Spare a coin for a secret?",
      requirements: { gold: 1 },
      rewards: { xp: 10, recipes: ['copper_nail', 'oak_plank', 'slate_wall'] },
      prerequisiteSlug: null
    }
  });

  // Construction Recipes
  const copperNail = await prisma.recipe.upsert({
    where: { slug: 'copper_nail' },
    update: { isSecret: true },
    create: {
      slug: 'copper_nail',
      isSecret: true,
      name: 'Copper Nail',
      description: 'Simple nails.',
      skill: 'smithing',
      level: 1,
      xp: 10,
      craftTime: 2,
      resultItemSlug: 'copper_nail',
      resultQuantity: 10,
      ingredients: { copper_ore: 1 }
    }
  });

  const oakPlank = await prisma.recipe.upsert({
    where: { slug: 'oak_plank' },
    update: { isSecret: true, skill: 'carpentry' },
    create: {
      slug: 'oak_plank',
      isSecret: true,
      name: 'Oak Plank',
      description: 'Sturdy wood plank.',
      skill: 'carpentry',
      level: 1,
      xp: 100,
      craftTime: 60,
      resultItemSlug: 'oak_plank',
      ingredients: { oak_wood: 100, copper_nail: 100 }
    }
  });

  const slateWall = await prisma.recipe.upsert({
    where: { slug: 'slate_wall' },
    update: { isSecret: true, skill: 'masonry' },
    create: {
      slug: 'slate_wall',
      isSecret: true,
      name: 'Slate Wall',
      description: 'Basic stone wall.',
      skill: 'masonry',
      level: 1,
      xp: 1000,
      craftTime: 60,
      resultItemSlug: 'slate_wall',
      ingredients: { slate: 100 }
    }
  });

  // --- Enemies ---
  const chicken = await prisma.enemy.upsert({
    where: { slug: 'chicken' },
    update: {
      minGold: 1, maxGold: 3
    },
    create: {
      slug: 'chicken',
      name: 'Chicken',
      level: 1,
      minHp: 5, maxHp: 8,
      minAtk: 1, maxAtk: 2,
      minDef: 0, maxDef: 0,
      speed: 1,
      minGold: 1, maxGold: 3,
      drops: {
        create: [
          { itemId: (await prisma.item.findUnique({ where: { slug: 'feather' } })).id, chance: 0.5, minQuantity: 1, maxQuantity: 2 }
        ]
      }
    }
  });

  const rat = await prisma.enemy.upsert({
    where: { slug: 'rat' },
    update: {
      minGold: 2, maxGold: 4
    },
    create: {
      slug: 'rat',
      name: 'Rat',
      level: 2,
      minHp: 8, maxHp: 12,
      minAtk: 2, maxAtk: 3,
      minDef: 0, maxDef: 1,
      speed: 2,
      minGold: 2, maxGold: 4
    }
  });

  // --- Location Enemies ---
  // Wilderness Clearing -> Chicken (100%)
  // Damp Cave -> Rat (100%)
  const wildernessClearing = await prisma.location.findFirst({ where: { name: 'Wilderness Clearing' } });
  if (wildernessClearing) {
    await prisma.locationEnemy.create({
      data: { locationId: wildernessClearing.id, enemyId: chicken.id, spawnRate: 1.0 }
    });
  }

  const dampCave = await prisma.location.findFirst({ where: { name: 'Damp Cave' } });
  if (dampCave) {
    await prisma.locationEnemy.create({
      data: { locationId: dampCave.id, enemyId: rat.id, spawnRate: 1.0 }
    });
  }

  // --- Town Map Locations ---
  await prisma.location.upsert({
    where: { id: 'town_exit' },
    update: {},
    create: {
      id: 'town_exit',
      mapId: 'town',
      name: 'Town Gate',
      description: 'Exit to the wilderness.',
      type: 'portal',
      x: 0, y: 0
    }
  });

  await prisma.location.create({
    data: { mapId: 'town', name: 'General Store', description: 'Trade goods.', type: 'merchant', x: 1, y: 0 }
  });

  await prisma.location.create({
    data: { mapId: 'town', name: 'Blacksmith', description: 'He looks busy.', type: 'npc', x: -1, y: 0 }
  });

  await prisma.location.create({
    data: { mapId: 'town', name: 'Battle Gear', description: 'Swords and Shields.', type: 'merchant', x: 0, y: 1 }
  });

  await prisma.location.create({
    data: { mapId: 'town', name: 'Clothier', description: 'Fine clothes.', type: 'merchant', x: 0, y: -1 }
  });

  await prisma.location.create({
    data: { mapId: 'town', name: 'Jeweler', description: 'Fine jewelry.', type: 'merchant', x: 1, y: 1 }
  });

  await prisma.location.create({
    data: { mapId: 'town', name: 'Dark Alley', description: 'Shady.', type: 'npc', x: -1, y: -1 }
  });

  await prisma.location.create({
    data: { mapId: 'town', name: 'The Inn', description: 'Hire workers here.', type: 'inn', x: -1, y: 1 }
  });

  // Crafting Stations
  await prisma.location.create({
    data: { mapId: 'town', name: 'The Forge', description: 'Bellowing fires.', type: 'crafting', resourceType: 'smithing', x: -2, y: 0 }
  });

  await prisma.location.create({
    data: { mapId: 'town', name: 'Carpentry Shop', description: 'Smells of sawdust.', type: 'crafting', resourceType: 'carpentry', x: 2, y: 0 }
  });

  await prisma.location.create({
    data: { mapId: 'town', name: 'Masonry Yard', description: 'Stacks of stone.', type: 'crafting', resourceType: 'masonry', x: -2, y: 1 }
  });

  // --- NPCs ---
  const birdKeeper = await prisma.npc.upsert({
    where: { slug: 'bird_keeper' },
    update: {
      name: 'Bird Keeper',
      text: 'Have you seen any rare birds? I love feathers!',
      questSlug: 'feather_collection'
    },
    create: {
      slug: 'bird_keeper',
      name: 'Bird Keeper',
      text: 'Have you seen any rare birds? I love feathers!',
      questSlug: 'feather_collection'
    }
  });

  const joker = await prisma.npc.upsert({
    where: { slug: 'joker' },
    update: {
      name: 'Joker',
      text: 'Hehehe! Do you want a prize?',
      questSlug: 'jokers_gift'
    },
    create: {
      slug: 'joker',
      name: 'Joker',
      text: 'Hehehe! Do you want a prize?',
      questSlug: 'jokers_gift'
    }
  });

  const smith = await prisma.npc.upsert({
    where: { slug: 'blacksmith' },
    update: {
      name: 'The Smith',
      text: 'Iron is the backbone of this town.',
      questSlug: 'smith_request'
    },
    create: {
      slug: 'blacksmith',
      name: 'The Smith',
      text: 'Iron is the backbone of this town.',
      questSlug: 'smith_request'
    }
  });

  // Link NPC to Wilderness Clearing
  const wc = await prisma.location.findFirst({ where: { name: 'Wilderness Clearing' } });
  if (wc) {
    await prisma.locationNpc.upsert({
      where: { locationId_npcId: { locationId: wc.id, npcId: birdKeeper.id } },
      update: {},
      create: { locationId: wc.id, npcId: birdKeeper.id }
    });
  }

  // Link Joker to Dark Alley
  const da = await prisma.location.findFirst({ where: { name: 'Dark Alley' } });
  if (da) {
    await prisma.locationNpc.upsert({
      where: { locationId_npcId: { locationId: da.id, npcId: joker.id } },
      update: {},
      create: { locationId: da.id, npcId: joker.id }
    });
  }

  // Link Smith to Blacksmith
  const bs = await prisma.location.findFirst({ where: { name: 'Blacksmith' } });
  if (bs) {
    await prisma.locationNpc.upsert({
      where: { locationId_npcId: { locationId: bs.id, npcId: smith.id } },
      update: {},
      where: { locationId_npcId: { locationId: bs.id, npcId: smith.id } },
      update: {},
      create: { locationId: bs.id, npcId: smith.id }
    });
  }

  // Drunk NPC
  const drunk = await prisma.npc.upsert({
    where: { slug: 'drunk' },
    update: {
      name: 'The Drunk',
      text: 'Hic! ...whaddya want?',
      questSlug: 'drunk_secret'
    },
    create: {
      slug: 'drunk',
      name: 'The Drunk',
      text: 'Hic! ...whaddya want?',
      questSlug: 'drunk_secret'
    }
  });

  // Link Drunk to Inn
  const inn = await prisma.location.findFirst({ where: { name: 'The Inn' } });
  if (inn) {
    await prisma.locationNpc.upsert({
      where: { locationId_npcId: { locationId: inn.id, npcId: drunk.id } },
      update: {},
      create: { locationId: inn.id, npcId: drunk.id }
    });
  }

  // Mixed Enemy Location
  // Dev Aid Quest
  const qDev = await prisma.quest.upsert({
    where: { slug: 'dev_aid' },
    update: {
      title: "Dev Aid",
      description: "Psst. Want some gear? Bring me 1 Oak Wood.",
      requirements: { oak_wood: 1 },
      rewards: { xp: 1 }, // Magic happens in controller
      prerequisiteSlug: null
    },
    create: {
      slug: 'dev_aid',
      title: "Dev Aid",
      description: "Psst. Want some gear? Bring me 1 Oak Wood.",
      requirements: { oak_wood: 1 },
      rewards: { xp: 1 },
      prerequisiteSlug: null
    }
  });

  // Cheater NPC
  const cheater = await prisma.npc.upsert({
    where: { slug: 'cheater' },
    update: {
      name: 'The Cheater',
      text: 'I have friends in high places.',
      questSlug: 'dev_aid'
    },
    create: {
      slug: 'cheater',
      name: 'The Cheater',
      text: 'I have friends in high places.',
      questSlug: 'dev_aid'
    }
  });

  // Link Cheater to Dark Alley
  if (da) {
    await prisma.locationNpc.upsert({
      where: { locationId_npcId: { locationId: da.id, npcId: cheater.id } },
      update: {},
      create: { locationId: da.id, npcId: cheater.id }
    });
  }

  const barn = await prisma.location.create({
    data: {
      mapId: 'world_map',
      name: 'Overgrown Barn',
      description: 'It smells faintly of hay and cheese.',
      type: 'wild',
      x: 3, y: 3,
      enemies: {
        create: [
          { enemyId: chicken.id, spawnRate: 0.5 },
          { enemyId: rat.id, spawnRate: 0.5 }
        ]
      }
    }
  });
}

console.log('Seed complete.');
main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
