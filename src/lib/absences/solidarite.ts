// Journée de solidarité en mode « jour de RTT retiré » (décision D23) : pour une année, on retire
// à chaque collaborateur 1 jour de RTT à temps plein, au prorata de son temps de travail
// (C. trav., art. L3133-10), en commençant par les RTT les plus anciens. Une seule fois par année.
import type { Collaborateur } from "../collaborateurs/types";
import { retraitSolidarite } from "./calendrier";
import { imputer, type Compteurs } from "./compteurs";

export function retirerSolidariteRtt(
  personnes: Pick<Collaborateur, "id" | "prenom" | "nom" | "tauxTempsTravail">[],
  compteursDe: (id: string) => Compteurs,
) {
  const nouveaux: Record<string, Compteurs> = {};
  const insuffisants: string[] = [];
  personnes.forEach((p) => {
    const r = imputer(compteursDe(p.id), "rtt", retraitSolidarite(p.tauxTempsTravail));
    if (r) nouveaux[p.id] = r.compteurs;
    else insuffisants.push(`${p.prenom} ${p.nom}`);
  });
  return { nouveaux, insuffisants };
}
