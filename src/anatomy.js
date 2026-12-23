// Modeldeki parça adlarını ("Allen_superior_frontal_gyrus_L") okunur isimlere
// ve bölgelere çevirir. Three.js'e bağlı değildir.
import { TURKISH_NAMES } from './turkish.js';

// Sıra önemli: ilk eşleşen kazanır.
export const GROUPS = [
  { id: 'white', label: 'Ak madde', color: 0xd9d4c7, info: 'Beyin bölgelerini birbirine bağlayan sinir lifi yolları.', match: /white_matter|corpus_callosum|commissure|fornix|_tract|optic_radiation|optic_chiasm/ },
  { id: 'ventricles', label: 'Karıncıklar (ventriküller)', color: 0x3aa8ff, info: 'Beyin omurilik sıvısıyla dolu boşluklar ve kanallar.', match: /ventricle|aqueduct|central_canal/ },
  { id: 'cerebellum', label: 'Beyincik', color: 0xff8a3d, info: 'Hareket uyumunu ve dengeyi sağlar.', match: /cerebell(?!.*peduncle)|vermis/ },
  { id: 'brainstem', label: 'Beyin sapı ve orta beyin', color: 0xc7e34a, info: 'Beyni omuriliğe bağlar; solunum, uyku ve reflekslerde görev alır.', match: /pons|pontine|medulla|midbrain|colliculus|substantia_nigra|red_nucleus|peduncle|inferior_olive|pretectal/ },
  { id: 'diencephalon', label: 'Talamus ve hipotalamus', color: 0xffd23f, info: 'Duyu sinyallerini iletir; açlık ve uyku gibi vücut durumlarını düzenler.', match: /thalam|_HTH|hypothalamus|geniculate|habenular|pineal|zona_incerta|midline_nuclear|centromedian|parafascicular|ventral_posterior_(lateral|medial)/ },
  { id: 'basal', label: 'Bazal çekirdekler', color: 0x2ee6a6, info: 'Hareketlerin seçilip başlatılmasına yardım eder; alışkanlık ve ödülde rol oynar.', match: /caudate|putamen|pallidus|accumbens|claustrum|basal_forebrain|septal/ },
  { id: 'limbic', label: 'Limbik sistem', color: 0xff4f8b, info: 'Bellek ve duygularda görev alır.', match: /hippocamp|amygdal|stria_terminalis|cingulat|cingulo|subcallosal|ambiens|_lateral_nucleus|_medial_nucleus|basolateral|basomedial|cortical_nucleus|central_nuclear_group/i },
  { id: 'occipital', label: 'Oksipital lob (artkafa)', color: 0xb06bff, info: 'Görmeyi işler.', match: /occipital|cuneus(?<!precuneus)|lingual/ },
  { id: 'temporal', label: 'Temporal lob (şakak)', color: 0x4fd1ff, info: 'İşitme, dili anlama ve nesne tanıma.', match: /temporal|temporale|planum_polare|perirhinal/ },
  { id: 'parietal', label: 'Parietal lob (yan)', color: 0x5b7cff, info: 'Dokunma, beden konumu ve mekânsal dikkat.', match: /postcentral|parietal|supramarginal|_angular|precuneus|paracentral_lobule_caudal/ },
  { id: 'frontal', label: 'Frontal lob (alın)', color: 0xff6fd8, info: 'Planlama, karar verme, konuşma üretimi ve istemli hareket.', match: /frontal(?!.*insular)|precentral|orbital|rectus|rostral_gyrus|paracentral|paracingulate|frontomarginal/ },
  { id: 'other', label: 'İnsula ve koku alanları', color: 0x9fe8d8, info: 'Tat, koku ve iç beden sinyallerinin farkındalığı.', match: /insula|olfactory|piriform/ },
];

// Atlas adlarındaki yazım hataları ve kısaltmalar
const FIXES = [
  [/^ingulo/, 'cingulo'],
  [/ HTH/g, ' hypothalamus'],
  [/Heschls gyrus/, "(Heschl's)"],
  [/ Fl$| Tl$/, ''],
  [/ of FuGt/, ' of fusiform gyrus'],
  [/^VH M /, ''],
];

export function describePart(nodeName) {
  const side = /_L$/.test(nodeName) ? 'Sol' : /_R$/.test(nodeName) ? 'Sağ' : '';
  let name = nodeName.replace(/^Allen_/, '').replace(/_[LR]$/, '').replace(/_/g, ' ');
  for (const [pattern, replacement] of FIXES) name = name.replace(pattern, replacement);
  name = name[0].toUpperCase() + name.slice(1);
  const group = GROUPS.find((g) => g.match.test(nodeName)) ?? null;
  // name: İngilizce atlas adı, nameTr: Türkçesi
  return { name, nameTr: TURKISH_NAMES[name] ?? name, side, group };
}
