// Cloche des notifications de la GTA (décision D26), avec la liste des notifications non lues.
// Les notifications flottantes (à l'ouverture et au changement de compte) sont lancées par la page.
import { Bell, Check, CheckCircle2, Clock, XCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { Notification } from "@/lib/absences/notifications";
import { cn } from "@/lib/utils";

const ICONES = {
  VALIDEE: CheckCircle2,
  REFUSEE: XCircle,
  ANNULEE: XCircle,
  A_TRAITER: Clock,
} as const;

export function ClocheNotifications({
  notifications,
  onLire,
  onToutLire,
}: {
  notifications: Notification[];
  onLire: (cle: string) => void;
  onToutLire: () => void;
}) {
  const [ouvert, setOuvert] = useState(false);
  const zone = useRef<HTMLDivElement>(null);
  const n = notifications.length;

  useEffect(() => {
    if (!ouvert) return;
    const fermer = (e: MouseEvent | KeyboardEvent) => {
      if (
        e instanceof KeyboardEvent ? e.key === "Escape" : !zone.current?.contains(e.target as Node)
      )
        setOuvert(false);
    };
    document.addEventListener("mousedown", fermer);
    document.addEventListener("keydown", fermer);
    return () => {
      document.removeEventListener("mousedown", fermer);
      document.removeEventListener("keydown", fermer);
    };
  }, [ouvert]);

  return (
    <div className="relative" ref={zone}>
      <Button
        variant={n > 0 ? "default" : "outline"}
        className="relative"
        aria-expanded={ouvert}
        aria-label={n ? `Notifications : ${n} non lue(s)` : "Notifications : aucune nouvelle"}
        onClick={() => setOuvert((o) => !o)}
      >
        <Bell className={cn(n > 0 && "animate-pulse")} />
        Notifications
        {n > 0 && (
          <span className="absolute -top-2 -right-2 flex size-6 items-center justify-center rounded-full bg-destructive text-xs font-bold text-white">
            {n > 9 ? "9+" : n}
          </span>
        )}
      </Button>
      {ouvert && (
        <div
          className="absolute right-0 z-30 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-card p-3 shadow-lg"
          role="dialog"
          aria-label="Notifications"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="font-display text-lg">Notifications</p>
            {n > 0 && (
              <Button size="sm" variant="ghost" onClick={onToutLire}>
                Tout marquer comme lu
              </Button>
            )}
          </div>
          {n === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">
              Aucune nouvelle notification.
            </p>
          ) : (
            <ul className="max-h-96 space-y-2 overflow-y-auto">
              {notifications.map((x) => {
                const Icone = ICONES[x.genre];
                return (
                  <li
                    key={x.cle}
                    className={cn(
                      "flex items-start gap-2 rounded-lg border p-2 text-sm",
                      x.genre === "REFUSEE" || x.genre === "ANNULEE"
                        ? "border-destructive/40 bg-destructive/5"
                        : x.genre === "VALIDEE"
                          ? "border-success/40 bg-success/5"
                          : "border-warning/50 bg-warning/10",
                    )}
                  >
                    <Icone className="mt-0.5 size-4 shrink-0" aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{x.titre}</span>
                      <span className="block text-xs text-muted-foreground">{x.detail}</span>
                    </span>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="size-7"
                      aria-label="Marquer comme lu"
                      onClick={() => onLire(x.cle)}
                    >
                      <Check />
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
