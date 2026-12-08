// Raccoglie tutti i file di dati JSON del gioco in un unico posto.
// Per modificare il gioco basta cambiare i file nella cartella "dati/".
import paletteJson from '../dati/palette.json';
import tileJson from '../dati/grafica/tile.json';
import spriteJson from '../dati/grafica/sprite.json';
import fontJson from '../dati/grafica/font.json';
import personaggiJson from '../dati/personaggi.json';
import npcJson from '../dati/npc.json';
import oggettiJson from '../dati/oggetti.json';
import glossarioJson from '../dati/glossario.json';
import capitolo1Json from '../dati/dialoghi/capitolo1.json';
import capitolo2Json from '../dati/dialoghi/capitolo2.json';
import capitolo3Json from '../dati/dialoghi/capitolo3.json';
import capitolo4Json from '../dati/dialoghi/capitolo4.json';
import cataniaJson from '../dati/mappe/catania.json';
import viaEtneaJson from '../dati/mappe/via_etnea.json';
import bottegaJson from '../dati/mappe/bottega_pupi.json';
import armeriaJson from '../dati/mappe/armeria.json';
import sotterraneiJson from '../dati/mappe/sotterranei.json';
import aciTrezzaJson from '../dati/mappe/aci_trezza.json';
import scoglieraJson from '../dati/mappe/scogliera.json';
import arcileJson from '../dati/mappe/arcile.json';
import grottaMarinaJson from '../dati/mappe/grotta_marina.json';
import fiumicinoJson from '../dati/mappe/fiumicino.json';
import portoTraianoJson from '../dati/mappe/porto_traiano.json';
import eroiJson from '../dati/battaglia/eroi.json';
import abilitaJson from '../dati/battaglia/abilita.json';
import nemiciJson from '../dati/battaglia/nemici.json';
import aiutantiJson from '../dati/battaglia/aiutanti.json';
import equipJson from '../dati/equipaggiamento.json';
import negoziJson from '../dati/negozi.json';
import type { DatiBattaglia, DefAbilita, DefAiutante, DefNemico, Statistiche } from './battaglia/motore';
import type {
  ColorePalette,
  DatiFont,
  DefinizioneEquip,
  DefinizioneMappa,
  DefinizioneNegozio,
  DefinizioneOggetto,
  DefinizionePersonaggio,
  DefinizioneSprite,
  DefinizioneTile,
  PassoDialogo,
  PersonaggioSpeciale,
} from './tipi';

export const PALETTE: ColorePalette[] = paletteJson.colori;
export const TILE: Record<string, DefinizioneTile> = tileJson.tile as Record<string, DefinizioneTile>;
export const SPRITE: Record<string, DefinizioneSprite> = spriteJson.sprite as Record<string, DefinizioneSprite>;
export const FONT: DatiFont = fontJson as unknown as DatiFont;
export const PROTAGONISTI = personaggiJson.protagonisti as DefinizionePersonaggio[];
export const AIUTANTI = personaggiJson.aiutanti as DefinizionePersonaggio[];
export const NPC = npcJson.personaggi as DefinizionePersonaggio[];
export const SPECIALI = npcJson.speciali as PersonaggioSpeciale[];
export const OGGETTI: Record<string, DefinizioneOggetto> = oggettiJson.oggetti as Record<string, DefinizioneOggetto>;
export const GLOSSARIO: Record<string, string> = glossarioJson.parole;
export const EQUIPAGGIAMENTO = equipJson.equipaggiamento as unknown as Record<string, DefinizioneEquip>;
export const NEGOZI = negoziJson.negozi as unknown as Record<string, DefinizioneNegozio>;
export const PREZZI_CIBO: Record<string, number> = negoziJson.prezzi;

/** Nome leggibile di un oggetto, di un equipaggiamento o dei tarì. */
export function nomeOggetto(id: string): string {
  if (id === 'tari') return 'tarì';
  return OGGETTI[id]?.nome ?? EQUIPAGGIAMENTO[id]?.nome ?? id;
}

/** Prezzo d'acquisto (cibo o equipaggiamento). */
export function prezzoDi(id: string): number {
  return EQUIPAGGIAMENTO[id]?.prezzo ?? PREZZI_CIBO[id] ?? 0;
}
export const DIALOGHI: Record<string, PassoDialogo[]> = {
  ...(capitolo1Json.dialoghi as unknown as Record<string, PassoDialogo[]>),
  ...(capitolo2Json.dialoghi as unknown as Record<string, PassoDialogo[]>),
  ...(capitolo3Json.dialoghi as unknown as Record<string, PassoDialogo[]>),
  ...(capitolo4Json.dialoghi as unknown as Record<string, PassoDialogo[]>),
};
export const MAPPE: Record<string, DefinizioneMappa> = {
  catania: cataniaJson as unknown as DefinizioneMappa,
  via_etnea: viaEtneaJson as unknown as DefinizioneMappa,
  sotterranei: sotterraneiJson as unknown as DefinizioneMappa,
  bottega_pupi: bottegaJson as unknown as DefinizioneMappa,
  armeria: armeriaJson as unknown as DefinizioneMappa,
  aci_trezza: aciTrezzaJson as unknown as DefinizioneMappa,
  scogliera: scoglieraJson as unknown as DefinizioneMappa,
  arcile: arcileJson as unknown as DefinizioneMappa,
  grotta_marina: grottaMarinaJson as unknown as DefinizioneMappa,
  fiumicino: fiumicinoJson as unknown as DefinizioneMappa,
  porto_traiano: portoTraianoJson as unknown as DefinizioneMappa,
};

// ---------- Battaglia ----------
export interface DefEroeBattaglia {
  attacco: { nome: string };
  base: Statistiche;
  crescita: Statistiche;
  abilita: { id: string; livello: number }[];
}
export const EROI_BATTAGLIA = eroiJson.eroi as Record<string, DefEroeBattaglia>;
export const ESPERIENZA_TOTALE: number[] = eroiJson.esperienzaTotale;
export const LIVELLO_MASSIMO: number = eroiJson.livelloMassimo;
export const ABILITA = abilitaJson.abilita as unknown as Record<string, DefAbilita>;
export const NEMICI = nemiciJson.nemici as unknown as Record<string, DefNemico>;
export const AIUTANTI_BATTAGLIA = aiutantiJson.aiutanti as unknown as Record<string, DefAiutante>;
export const CARICA_AIUTO: number = aiutantiJson.caricaNecessaria;
export const DATI_BATTAGLIA: DatiBattaglia = { abilita: ABILITA, nemici: NEMICI, aiutanti: AIUTANTI_BATTAGLIA, oggetti: OGGETTI };

/** Tutti i personaggi disegnabili (protagonisti, aiutanti, NPC). */
export const TUTTI_I_PERSONAGGI = [...PROTAGONISTI, ...AIUTANTI, ...NPC];

export function trovaPersonaggio(id: string): DefinizionePersonaggio | undefined {
  return TUTTI_I_PERSONAGGI.find((p) => p.id === id);
}

export function trovaSpeciale(id: string): PersonaggioSpeciale | undefined {
  return SPECIALI.find((p) => p.id === id);
}

/** Nome da mostrare nei dialoghi. */
/** Nomi in più (personaggi del prototipo azione che il gioco a turni non ha). */
export const NOMI_EXTRA: Record<string, string> = {};
export function nomeDi(id: string): string {
  return NOMI_EXTRA[id] ?? trovaPersonaggio(id)?.nome ?? trovaSpeciale(id)?.nome ?? id;
}
