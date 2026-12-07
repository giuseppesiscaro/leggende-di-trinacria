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
import cataniaJson from '../dati/mappe/catania.json';
import viaEtneaJson from '../dati/mappe/via_etnea.json';
import bottegaJson from '../dati/mappe/bottega_pupi.json';
import type {
  ColorePalette,
  DatiFont,
  DefinizioneMappa,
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
export const DIALOGHI: Record<string, PassoDialogo[]> = {
  ...(capitolo1Json.dialoghi as unknown as Record<string, PassoDialogo[]>),
};
export const MAPPE: Record<string, DefinizioneMappa> = {
  catania: cataniaJson as unknown as DefinizioneMappa,
  via_etnea: viaEtneaJson as unknown as DefinizioneMappa,
  bottega_pupi: bottegaJson as unknown as DefinizioneMappa,
};

/** Tutti i personaggi disegnabili (protagonisti, aiutanti, NPC). */
export const TUTTI_I_PERSONAGGI = [...PROTAGONISTI, ...AIUTANTI, ...NPC];

export function trovaPersonaggio(id: string): DefinizionePersonaggio | undefined {
  return TUTTI_I_PERSONAGGI.find((p) => p.id === id);
}

export function trovaSpeciale(id: string): PersonaggioSpeciale | undefined {
  return SPECIALI.find((p) => p.id === id);
}

/** Nome da mostrare nei dialoghi. */
export function nomeDi(id: string): string {
  return trovaPersonaggio(id)?.nome ?? trovaSpeciale(id)?.nome ?? id;
}
