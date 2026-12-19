import { useEffect, useState } from "react";
import { Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { listTeam, setTeamAccess } from "@/lib/server-fns";
import { initials } from "@/lib/format";

export default function TeamAccessSection() {
  const loadTeam = listTeam;
  const saveAccess = setTeamAccess;
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");

  useEffect(() => {
    loadTeam()
      .then((list) => setMembers(list))
      .catch(() => setMembers([]))
      .finally(() => setLoading(false));
  }, [loadTeam]);

  const toggle = async (member) => {
    setBusyId(member.id);
    try {
      const result = await saveAccess({
        data: { id: member.id, team_access: !member.team_access },
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setMembers((prev) =>
        prev.map((item) =>
          item.id === member.id ? { ...item, team_access: !item.team_access } : item,
        ),
      );
      toast.success(
        member.team_access ? "Acesso da equipe removido." : "Acesso da equipe liberado.",
      );
    } catch {
      toast.error("Não foi possível salvar o acesso.");
    } finally {
      setBusyId("");
    }
  };

  return (
    <section className="surface mt-4 p-5">
      <div className="flex items-center gap-2">
        <ShieldCheck className="h-4 w-4 text-[#2563EB]" strokeWidth={2} />
        <p className="eyebrow">Equipe</p>
      </div>
      <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">
        Quem tem acesso da equipe vê e edita todos os eventos, clientes e finanças. Sem o acesso,
        a pessoa só vê o que ela mesma cadastrou.
      </p>

      {loading ? (
        <div className="flex justify-center py-6">
          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
        </div>
      ) : members.length === 0 ? (
        <p className="mt-3 text-[12.5px] text-muted-foreground">Nenhum usuário cadastrado.</p>
      ) : (
        <div className="mt-3 space-y-2">
          {members.map((member) => (
            <div
              key={member.id}
              className="flex items-center gap-3 rounded-xl border border-border p-3"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0F172A] text-[11px] font-semibold text-white">
                {initials(member.full_name || member.username || "OB")}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold text-foreground">
                  {member.full_name || member.username}
                </p>
                <p className="truncate text-[11.5px] text-muted-foreground">@{member.username}</p>
              </div>
              {member.role === "admin" ? (
                <span className="rounded-full bg-[#EFF6FF] px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wide text-[#1D4ED8]">
                  Admin
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => toggle(member)}
                  disabled={busyId === member.id}
                  className={
                    member.team_access
                      ? "shrink-0 rounded-lg border border-border px-3 py-1.5 text-[11.5px] font-semibold text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
                      : "shrink-0 rounded-lg bg-[#2563EB] px-3 py-1.5 text-[11.5px] font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-50"
                  }
                >
                  {busyId === member.id
                    ? "..."
                    : member.team_access
                      ? "Remover acesso"
                      : "Liberar acesso"}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}