import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describePart } from '../src/anatomy.js';
import { TURKISH_NAMES } from '../src/turkish.js';

const glb = readFileSync(new URL('../public/models/brain.glb', import.meta.url));
const json = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString('utf8'));
const meshNames = json.nodes.filter((n) => n.mesh !== undefined).map((n) => n.name);

test('every mesh in the model belongs to a group', () => {
  assert.deepEqual(meshNames.filter((n) => !describePart(n).group), []);
});

test('well-known structures land in the right group', () => {
  const expected = {
    Allen_precentral_gyrus_L: 'frontal',
    Allen_postcentral_gyrus_R: 'parietal',
    Allen_precuneus_L: 'parietal',
    Allen_cuneus_L: 'occipital',
    Allen_superior_temporal_gyrus_L: 'temporal',
    Allen_occipitotemporal_fusiform_gyrus_temporal_part_L: 'temporal',
    Allen_head_of_hippocampus_R: 'limbic',
    Allen_lateral_nucleus_L: 'limbic',
    Allen_putamen_L: 'basal',
    Allen_ventral_posterior_lateral_nucleus_L: 'diencephalon',
    Allen_anterior_olfactory_nucleus_L: 'other',
    Allen_inferior_frontal_gyrus_triangular_part_L: 'frontal',
    Allen_frontomarginal_gyrus_R: 'frontal',
    Allen_thalamus_L: 'diencephalon',
    Allen_red_nucleus_R: 'brainstem',
    Allen_cerebellar_vermis_L: 'cerebellum',
    Allen_middle_cerebellar_peduncle_L: 'brainstem',
    Allen_corpus_callosum_R: 'white',
    Allen_fourth_ventricle_L: 'ventricles',
    Allen_frontal_agranular_insular_cortex_area_Fl_L: 'other',
  };
  for (const [name, id] of Object.entries(expected)) assert.equal(describePart(name).group.id, id, name);
});

test('every part has a Turkish name', () => {
  const missing = meshNames.map((n) => describePart(n).name).filter((name) => !(name in TURKISH_NAMES));
  assert.deepEqual([...new Set(missing)], []);
});

test('names are readable', () => {
  const part = describePart('Allen_superior_frontal_gyrus_L');
  assert.equal(part.name, 'Superior frontal gyrus');
  assert.equal(part.side, 'Sol');
  assert.equal(part.nameTr, 'Üst frontal girus');
});
