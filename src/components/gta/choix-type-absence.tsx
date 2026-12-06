// Choix du type d'absence : une catégorie dépliable par groupe (Congés et repos, Maladie…),
// avec la couleur et l'abréviation de chaque type. Navigation au clavier : Tab, Entrée, flèches.
import { ChevronRight } from "lucide-react";
import { useState } from "react";
import type { TypeAbsence } from "@/lib/absences/demandes";
import {
  couleurTexte,
  estAbsence,
  infoAbsence,
  typesParCategorie,
  type CategorieAbsence,
} from "@/lib/absences/types-absence";
import { styleStatut } from "./style-statut";
import { cn } from "@/lib/utils";

export function PastilleType({ code, className }: { code: string; className?: string }) {
  const info = infoAbsence(code);
  return (
    <span
      className={cn(
        "inline-flex h-5 w-9 shrink-0 items-center justify-center rounded text-[0.6rem] font-bold",
        className,
      )}
      style={
        estAbsence(code)
          ? { background: info.couleur, color: couleurTexte(info.couleur) }
          : { ...styleStatut(info.couleur, "VALIDEE", true), color: info.couleur }
      }
      aria-hidden
    >
      {info.abreviation}
    </span>
  );
}

export function ChoixTypeAbsence({
  valeur,
  onChange,
}: {
  valeur: TypeAbsence;
  onChange: (type: TypeAbsence) => void;
}) {
  const groupes = typesParCategorie();
  const categorieChoisie = infoAbsence(valeur).categorie;
  const [ouvertes, setOuvertes] = useState<Set<CategorieAbsence>>(new Set([categorieChoisie]));

  function basculer(categorie: CategorieAbsence, ouverte: boolean) {
    setOuvertes((s) => {
      const copie = new Set(s);
      if (ouverte) copie.add(categorie);
      else copie.delete(categorie);
      return copie;
    });
  }

  return (
    <fieldset className="space-y-1.5">
      <legend className="mb-1 text-sm">Type (absence ou télétravail)</legend>
      {groupes.map((g) => {
        const contientChoix = g.categorie === categorieChoisie;
        return (
          <details
            key={g.categorie}
            open={ouvertes.has(g.categorie)}
            onToggle={(e) => basculer(g.categorie, e.currentTarget.open)}
            className="group rounded-lg border border-border bg-card"
          >
            <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
              <ChevronRight
                className="size-4 shrink-0 transition-transform group-open:rotate-90"
                aria-hidden
              />
              <span className="flex-1">{g.libelle}</span>
              {contientChoix && !ouvertes.has(g.categorie) && <PastilleType code={valeur} />}
              <span className="text-xs font-normal text-muted-foreground">{g.types.length}</span>
            </summary>
            <div className="space-y-0.5 px-2 pb-2">
              {g.types.map((t) => (
                <label
                  key={t.code}
                  className={cn(
                    "flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted",
                    valeur === t.code && "bg-muted font-medium",
                  )}
                >
                  <input
                    type="radio"
                    name="type-absence"
                    value={t.code}
                    checked={valeur === t.code}
                    aria-label={t.libelle}
                    onChange={() => onChange(t.code as TypeAbsence)}
                    className="accent-primary"
                  />
                  <PastilleType code={t.code} />
                  <span>{t.libelle}</span>
                </label>
              ))}
            </div>
          </details>
        );
      })}
    </fieldset>
  );
}
