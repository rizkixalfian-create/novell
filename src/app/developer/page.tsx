import {
  CheckCircle2,
  ExternalLink,
  Globe,
  Mail,
  MessageCircle,
  Send,
  XCircle,
} from "lucide-react";
import { DEVELOPER_PROFILE, REPO_AUDIT_LIST } from "@/lib/audit";

export const metadata = {
  title: "Developer & Audit Sumber",
  description: "Profil developer Lucien (Lucienskiy) dan laporan audit repository NovelL.",
};

export default function DeveloperPage() {
  const socials = [
    { label: "Website Portfolio", value: "lucienexe-portofolio.vercel.app", href: DEVELOPER_PROFILE.website, icon: Globe },
    { label: "Instagram", value: DEVELOPER_PROFILE.instagram, href: DEVELOPER_PROFILE.instagramUrl, icon: ExternalLink },
    { label: "Telegram", value: "@Lucienexeid", href: DEVELOPER_PROFILE.telegram, icon: Send },
    { label: "Email", value: DEVELOPER_PROFILE.email, href: `mailto:${DEVELOPER_PROFILE.email}`, icon: Mail },
    { label: "WhatsApp Channel", value: "Saluran Resmi", href: DEVELOPER_PROFILE.whatsappChannel, icon: MessageCircle },
    { label: "Discord", value: DEVELOPER_PROFILE.discord, href: "#", icon: MessageCircle },
  ];

  return (
    <div className="space-y-8 py-4">
      {/* Developer Profile Card */}
      <section className="glass-strong rounded-[2rem] p-6 sm:p-10">
        <div className="flex flex-col items-center gap-6 md:flex-row md:items-start md:gap-10">
          <div className="relative h-44 w-44 shrink-0 overflow-hidden rounded-3xl border-2 shadow-2xl" style={{ borderColor: "var(--glass-border)" }}>
            <img
              src={DEVELOPER_PROFILE.avatar}
              alt={`Foto profil ${DEVELOPER_PROFILE.name}`}
              className="h-full w-full object-cover object-top"
            />
          </div>

          <div className="flex-1 text-center md:text-left space-y-3">
            <span
              className="inline-block rounded-full px-3 py-1 text-xs font-semibold"
              style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
            >
              {DEVELOPER_PROFILE.status}
            </span>

            <h1 className="text-3xl font-extrabold tracking-tight">{DEVELOPER_PROFILE.name}</h1>
            <p className="text-sm font-medium" style={{ color: "var(--text-secondary)" }}>
              @{DEVELOPER_PROFILE.username} · {DEVELOPER_PROFILE.role}
            </p>

            <p className="text-sm max-w-2xl leading-relaxed" style={{ color: "var(--text-muted)" }}>
              Pengembang di balik NovelL. Fokus membangun aplikasi web modern yang cepat, bersih,
              dan siap produksi dengan pengalaman pengguna Liquid Glass yang nyaman.
            </p>

            <div className="grid gap-2.5 pt-3 sm:grid-cols-2 lg:grid-cols-3">
              {socials.map(({ label, value, href, icon: Icon }) => {
                const isLink = href && href !== "#";
                const Wrapper = isLink ? "a" : "div";
                return (
                  <Wrapper
                    key={label}
                    {...(isLink
                      ? {
                          href,
                          target: href.startsWith("mailto:") ? undefined : "_blank",
                          rel: "noopener noreferrer",
                        }
                      : {})}
                    className="glass-subtle flex items-center gap-3 rounded-2xl p-3 text-left transition-transform hover:scale-[1.01]"
                  >
                    <Icon className="h-4 w-4 shrink-0" style={{ color: "var(--accent)" }} />
                    <div className="min-w-0">
                      <span className="block text-[10px] uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
                        {label}
                      </span>
                      <span className="block truncate text-xs font-semibold">{value}</span>
                    </div>
                  </Wrapper>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Repository Audit Report */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Audit 3 Repository Referensi</h2>
          <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
            Hasil pemeriksaan teknis untuk kompatibilitas Vercel serverless dan kualitas integrasi data NovelL.
          </p>
        </div>

        <div className="grid gap-4">
          {REPO_AUDIT_LIST.map((repo) => (
            <div key={repo.name} className="glass rounded-3xl p-5 sm:p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <a
                  href={repo.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-base font-bold hover:underline"
                  style={{ color: "var(--accent)" }}
                >
                  {repo.name}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>

                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
                  style={{
                    background: repo.vercelCompatible ? "rgba(5,150,105,0.15)" : "rgba(225,29,72,0.14)",
                    color: repo.vercelCompatible ? "var(--success)" : "var(--danger)",
                  }}
                >
                  {repo.vercelCompatible ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <XCircle className="h-3.5 w-3.5" />
                  )}
                  {repo.status}
                </span>
              </div>

              <div className="flex flex-wrap gap-3 text-xs" style={{ color: "var(--text-muted)" }}>
                <span>Stack: {repo.stack}</span>
                <span>·</span>
                <span>Lisensi: {repo.license}</span>
                <span>·</span>
                <span>Aktivitas: {repo.lastActivity}</span>
              </div>

              <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                {repo.summary}
              </p>

              <div className="glass-subtle rounded-2xl p-3.5 text-xs" style={{ color: "var(--text-secondary)" }}>
                <strong>Rekomendasi Arsitektur:</strong> {repo.recommendation}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
