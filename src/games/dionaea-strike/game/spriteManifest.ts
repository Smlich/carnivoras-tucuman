export type SpriteKey =
  | 'hero_dionaea_biplane'
  | 'hero_dionaea_apex'
  | 'hero_dionaea_mafia'
  | 'pet_batricio'
  | 'pet_roy'
  | 'pet_sicario'
  | 'pet_palito'
  | 'pet_carpincho'
  | 'pet_tucan'
  | 'enemy_drone'
  | 'enemy_mosquito'
  | 'enemy_tank'
  | 'enemy_sniper'
  | 'enemy_flanker'
  | 'enemy_hornet'
  | 'enemy_locust'
  | 'enemy_bomber'
  | 'miniboss_lvl1_pampa'
  | 'miniboss_lvl2_jungle'
  | 'miniboss_lvl3_city'
  | 'miniboss_lvl4_viaduct'
  | 'miniboss_lvl5_andes'
  | 'boss_lvl1_pampa'
  | 'boss_lvl2_jungle'
  | 'boss_lvl3_city'
  | 'boss_lvl4_viaduct'
  | 'boss_lvl5_andes'
  | 'boss_queen_mothership'
  | 'boss_queen_enraged'
  | 'icon_dionaea'
  | 'icon_drosera'
  | 'icon_nepenthes'
  | 'icon_utricularia'
  | 'icon_sarracenia'
  | 'icon_pinguicula'
  | 'icon_heliamphora'
  | 'icon_cephalotus'
  | 'pickup_heart'
  | 'pickup_shield'
  | 'pickup_boost'
  | 'pickup_mutagen_pod'
  | 'vfx_portal_vortex'
  | 'vfx_portal_queen'
  | 'proj_thorn'
  | 'proj_mucilage'
  | 'proj_acid'
  | 'proj_vacuum'
  | 'proj_snap'
  | 'proj_frog_bubble'
  | 'proj_trumpet'
  | 'proj_crystal'
  | 'proj_solar_arc'
  | 'proj_mortar'
  | 'proj_jaw_guillotine'
  | 'proj_sticky_bola'
  | 'proj_mega_acid'
  | 'proj_singularity'
  | 'proj_supersonic_rocket'
  | 'proj_prism_crystal'
  | 'proj_solar_helix'
  | 'proj_cluster_bomb'
  | 'proj_pistol_shot'
  | 'proj_meow_wave'
  | 'proj_mate_shot'
  | 'proj_palito_heart'
  | 'proj_tucan_feather'
  | 'proj_apex_fusion_auto'
  | 'proj_apex_fusion_manual'
  | 'proj_enemy_stinger'
  | 'proj_enemy_plasma'
  | 'vfx_explosion_comic';

export interface SpriteFrameMeta { role: string; facing: 'right' | 'left' | 'center'; x: number; y: number; w: number; h: number; }
export const SPRITE_MANIFEST: Record<SpriteKey, SpriteFrameMeta> = {
  'hero_dionaea_biplane': { role: 'hero', facing: 'right', x: 296, y: 780, w: 256, h: 256 },
  'hero_dionaea_apex': { role: 'hero', facing: 'right', x: 556, y: 780, w: 256, h: 256 },
  'hero_dionaea_mafia': { role: 'hero', facing: 'right', x: 816, y: 780, w: 256, h: 256 },
  'pet_batricio': { role: 'pet', facing: 'right', x: 1180, y: 1268, w: 160, h: 160 },
  'pet_roy': { role: 'pet', facing: 'right', x: 1344, y: 1268, w: 160, h: 160 },
  'pet_sicario': { role: 'pet', facing: 'right', x: 1508, y: 1268, w: 160, h: 160 },
  'pet_palito': { role: 'pet', facing: 'right', x: 1672, y: 1268, w: 160, h: 160 },
  'pet_carpincho': { role: 'pet', facing: 'right', x: 1836, y: 1268, w: 160, h: 160 },
  'pet_tucan': { role: 'pet', facing: 'right', x: 4, y: 1464, w: 160, h: 160 },
  'enemy_drone': { role: 'enemy', facing: 'left', x: 4, y: 1072, w: 192, h: 192 },
  'enemy_mosquito': { role: 'enemy', facing: 'left', x: 200, y: 1072, w: 192, h: 192 },
  'enemy_tank': { role: 'enemy', facing: 'left', x: 396, y: 1072, w: 192, h: 192 },
  'enemy_sniper': { role: 'enemy', facing: 'left', x: 592, y: 1072, w: 192, h: 192 },
  'enemy_flanker': { role: 'enemy', facing: 'left', x: 788, y: 1072, w: 192, h: 192 },
  'enemy_hornet': { role: 'enemy', facing: 'left', x: 984, y: 1072, w: 192, h: 192 },
  'enemy_locust': { role: 'enemy', facing: 'left', x: 1180, y: 1072, w: 192, h: 192 },
  'enemy_bomber': { role: 'enemy', facing: 'left', x: 1376, y: 1072, w: 192, h: 192 },
  'miniboss_lvl1_pampa': { role: 'miniboss', facing: 'left', x: 780, y: 392, w: 288, h: 288 },
  'miniboss_lvl2_jungle': { role: 'miniboss', facing: 'left', x: 1072, y: 392, w: 288, h: 288 },
  'miniboss_lvl3_city': { role: 'miniboss', facing: 'left', x: 1364, y: 392, w: 288, h: 288 },
  'miniboss_lvl4_viaduct': { role: 'miniboss', facing: 'left', x: 1656, y: 392, w: 288, h: 288 },
  'miniboss_lvl5_andes': { role: 'miniboss', facing: 'left', x: 4, y: 780, w: 288, h: 288 },
  'boss_lvl1_pampa': { role: 'boss', facing: 'left', x: 4, y: 4, w: 384, h: 384 },
  'boss_lvl2_jungle': { role: 'boss', facing: 'left', x: 392, y: 4, w: 384, h: 384 },
  'boss_lvl3_city': { role: 'boss', facing: 'left', x: 780, y: 4, w: 384, h: 384 },
  'boss_lvl4_viaduct': { role: 'boss', facing: 'left', x: 1168, y: 4, w: 384, h: 384 },
  'boss_lvl5_andes': { role: 'boss', facing: 'left', x: 1556, y: 4, w: 384, h: 384 },
  'boss_queen_mothership': { role: 'boss', facing: 'left', x: 4, y: 392, w: 384, h: 384 },
  'boss_queen_enraged': { role: 'boss', facing: 'left', x: 392, y: 392, w: 384, h: 384 },
  'icon_dionaea': { role: 'icon', facing: 'center', x: 1572, y: 1072, w: 192, h: 192 },
  'icon_drosera': { role: 'icon', facing: 'center', x: 1768, y: 1072, w: 192, h: 192 },
  'icon_nepenthes': { role: 'icon', facing: 'center', x: 4, y: 1268, w: 192, h: 192 },
  'icon_utricularia': { role: 'icon', facing: 'center', x: 200, y: 1268, w: 192, h: 192 },
  'icon_sarracenia': { role: 'icon', facing: 'center', x: 396, y: 1268, w: 192, h: 192 },
  'icon_pinguicula': { role: 'icon', facing: 'center', x: 592, y: 1268, w: 192, h: 192 },
  'icon_heliamphora': { role: 'icon', facing: 'center', x: 788, y: 1268, w: 192, h: 192 },
  'icon_cephalotus': { role: 'icon', facing: 'center', x: 984, y: 1268, w: 192, h: 192 },
  'pickup_heart': { role: 'pickup', facing: 'center', x: 1720, y: 1628, w: 112, h: 112 },
  'pickup_shield': { role: 'pickup', facing: 'center', x: 1836, y: 1628, w: 112, h: 112 },
  'pickup_boost': { role: 'pickup', facing: 'center', x: 4, y: 1760, w: 112, h: 112 },
  'pickup_mutagen_pod': { role: 'pickup', facing: 'center', x: 120, y: 1760, w: 112, h: 112 },
  'vfx_portal_vortex': { role: 'vfx', facing: 'center', x: 1076, y: 780, w: 256, h: 256 },
  'vfx_portal_queen': { role: 'vfx', facing: 'center', x: 1336, y: 780, w: 256, h: 256 },
  'proj_thorn': { role: 'projectile', facing: 'right', x: 168, y: 1464, w: 128, h: 128 },
  'proj_mucilage': { role: 'projectile', facing: 'right', x: 300, y: 1464, w: 128, h: 128 },
  'proj_acid': { role: 'projectile', facing: 'right', x: 432, y: 1464, w: 128, h: 128 },
  'proj_vacuum': { role: 'projectile', facing: 'right', x: 564, y: 1464, w: 128, h: 128 },
  'proj_snap': { role: 'projectile', facing: 'right', x: 696, y: 1464, w: 128, h: 128 },
  'proj_frog_bubble': { role: 'projectile', facing: 'right', x: 828, y: 1464, w: 128, h: 128 },
  'proj_trumpet': { role: 'projectile', facing: 'right', x: 960, y: 1464, w: 128, h: 128 },
  'proj_crystal': { role: 'projectile', facing: 'right', x: 1092, y: 1464, w: 128, h: 128 },
  'proj_solar_arc': { role: 'projectile', facing: 'right', x: 1224, y: 1464, w: 128, h: 128 },
  'proj_mortar': { role: 'projectile', facing: 'right', x: 1356, y: 1464, w: 128, h: 128 },
  'proj_jaw_guillotine': { role: 'projectile', facing: 'right', x: 1488, y: 1464, w: 128, h: 128 },
  'proj_sticky_bola': { role: 'projectile', facing: 'right', x: 1620, y: 1464, w: 128, h: 128 },
  'proj_mega_acid': { role: 'projectile', facing: 'right', x: 1752, y: 1464, w: 128, h: 128 },
  'proj_singularity': { role: 'projectile', facing: 'right', x: 1884, y: 1464, w: 128, h: 128 },
  'proj_supersonic_rocket': { role: 'projectile', facing: 'right', x: 4, y: 1628, w: 128, h: 128 },
  'proj_prism_crystal': { role: 'projectile', facing: 'right', x: 136, y: 1628, w: 128, h: 128 },
  'proj_solar_helix': { role: 'projectile', facing: 'right', x: 268, y: 1628, w: 128, h: 128 },
  'proj_cluster_bomb': { role: 'projectile', facing: 'right', x: 400, y: 1628, w: 128, h: 128 },
  'proj_pistol_shot': { role: 'projectile', facing: 'right', x: 532, y: 1628, w: 128, h: 128 },
  'proj_meow_wave': { role: 'projectile', facing: 'right', x: 664, y: 1628, w: 128, h: 128 },
  'proj_mate_shot': { role: 'projectile', facing: 'right', x: 796, y: 1628, w: 128, h: 128 },
  'proj_palito_heart': { role: 'projectile', facing: 'right', x: 928, y: 1628, w: 128, h: 128 },
  'proj_tucan_feather': { role: 'projectile', facing: 'right', x: 1060, y: 1628, w: 128, h: 128 },
  'proj_apex_fusion_auto': { role: 'projectile', facing: 'right', x: 1192, y: 1628, w: 128, h: 128 },
  'proj_apex_fusion_manual': { role: 'projectile', facing: 'right', x: 1324, y: 1628, w: 128, h: 128 },
  'proj_enemy_stinger': { role: 'projectile', facing: 'left', x: 1456, y: 1628, w: 128, h: 128 },
  'proj_enemy_plasma': { role: 'projectile', facing: 'left', x: 1588, y: 1628, w: 128, h: 128 },
  'vfx_explosion_comic': { role: 'vfx', facing: 'center', x: 1596, y: 780, w: 256, h: 256 },
};
