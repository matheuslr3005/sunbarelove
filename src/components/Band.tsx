import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { ArrowUpRight, ChatCircleText, DownloadSimple, FilePdf, Play } from "@phosphor-icons/react";
import { asset } from "../asset";
import { track } from "../analytics";
import { BAND, type BandBlock } from "../content";
import { hasWhatsapp, whatsappLink } from "../lib";
import { Conveyor } from "./Conveyor";
import { Modal } from "./Modal";
import { Reveal } from "./Reveal";
import { Sun } from "./Sun";
import { VideoPlayer } from "./VideoPlayer";

const FALLBACK_POSTER = asset("media/fundo-nuvens.webp");
const HIRE_MESSAGE = "Oi! Quero contratar a Banda Sun, Bar & Love.";

/** Link do botão "Contrate aqui": o contato da banda, ou o WhatsApp do site, ou nada ainda. */
function hireLink(): string {
  if (BAND.contactUrl) return BAND.contactUrl;
  return hasWhatsapp ? whatsappLink(HIRE_MESSAGE) : "";
}

function HireButton({ location, className = "" }: { location: string; className?: string }) {
  const href = hireLink();
  const base = `inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full px-6 text-[15px] font-semibold ${className}`;
  if (!href) {
    return (
      <span aria-disabled="true" title="Contato para contratação em breve" className={`${base} cursor-not-allowed bg-cream/15 text-cream/70`}>
        <ChatCircleText size={20} weight="fill" /> Contrate aqui · contato em breve
      </span>
    );
  }
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => track("band_booking_click", { location })}
      className={`${base} bg-rose text-cream shadow-[0_12px_32px_-12px_rgba(240,40,110,0.9)] transition hover:brightness-110 active:scale-[0.97]`}
    >
      <ChatCircleText size={20} weight="fill" /> Contrate aqui
    </a>
  );
}

const AUDIOVISUAL_LABEL = "CLIQUE NO LINK E VEJA O AUDIOVISUAL COMPLETO";

/** Botão que leva direto ao audiovisual completo da banda no YouTube. */
function AudiovisualButton({ location, className = "" }: { location: string; className?: string }) {
  if (!BAND.audiovisualUrl) return null;
  return (
    <a
      href={BAND.audiovisualUrl}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => track("band_audiovisual_click", { location })}
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-sun px-6 py-3 text-center text-[15px] font-bold leading-tight text-deep shadow-[0_12px_32px_-12px_rgba(255,200,40,0.8)] transition hover:brightness-105 active:scale-[0.97] ${className}`}
    >
      <Play size={20} weight="fill" className="shrink-0" /> {AUDIOVISUAL_LABEL} <ArrowUpRight size={18} weight="bold" className="shrink-0" />
    </a>
  );
}

/** Botão "Presskit": abre o documento da banda dentro do site. */
function PresskitButton({ location, onOpen, className = "" }: { location: string; onOpen: () => void; className?: string }) {
  if (!BAND.presskit) return null;
  return (
    <button
      type="button"
      onClick={() => {
        track("band_presskit_open", { location });
        onOpen();
      }}
      className={`inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-cream/40 px-6 text-[15px] font-semibold transition hover:bg-cream/10 active:scale-[0.97] ${className}`}
    >
      <FilePdf size={20} weight="fill" /> Ver presskit
    </button>
  );
}

/** Documento da banda dentro do site: as páginas uma abaixo da outra, com o PDF para baixar. */
function PresskitViewer() {
  const kit = BAND.presskit;
  if (!kit) return null;
  return (
    <div>
      <div className="sticky top-0 z-[5] flex flex-wrap items-center justify-between gap-3 bg-night/95 p-4 pr-16 backdrop-blur md:p-5 md:pr-20">
        <p className="font-display text-2xl uppercase leading-tight">Presskit da banda</p>
        <div className="flex flex-wrap items-center gap-3">
          <a
            href={kit.pdf}
            download
            onClick={() => track("band_presskit_download")}
            className="inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-cream/40 px-5 text-[15px] font-semibold transition hover:bg-cream/10 active:scale-[0.97]"
          >
            <DownloadSimple size={18} weight="bold" /> Baixar PDF
          </a>
          <HireButton location="banda_presskit" className="!h-11 !px-5" />
        </div>
      </div>
      <div className="space-y-3 px-3 pb-4 md:px-5 md:pb-5">
        {kit.pages.map((page, i) => (
          <img
            key={page.src}
            src={page.src}
            alt={page.alt}
            width={1600}
            height={900}
            loading={i < 2 ? "eager" : "lazy"}
            decoding="async"
            draggable={false}
            className="block aspect-video w-full rounded-xl bg-night-2 object-cover ring-1 ring-cream/10"
          />
        ))}
      </div>
    </div>
  );
}

/** Vídeo mudo em loop que só toca enquanto está na tela (com "reduzir movimento", fica a capa parada). */
function AutoVideo({ src, poster, className }: { src: string; poster: string; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    const el = ref.current;
    if (!el || reduce) return;
    el.muted = true;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) void el.play().catch(() => undefined);
        else el.pause();
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduce]);
  return <video ref={ref} src={src} poster={poster} muted loop playsInline preload="metadata" draggable={false} className={className} />;
}

function BlockCard({ block, onOpen, clone, start }: { block: BandBlock; onOpen: (b: BandBlock) => void; clone: boolean; start: boolean }) {
  return (
    <button
      type="button"
      data-start={start ? "" : undefined}
      onClick={() => onOpen(block)}
      tabIndex={clone ? -1 : undefined}
      aria-hidden={clone || undefined}
      aria-label={`Assistir ${block.title}`}
      className="group relative block aspect-video w-[78vw] max-w-[400px] shrink-0 overflow-hidden rounded-card text-left ring-1 ring-cream/20 sm:w-[360px] lg:w-[380px]"
    >
      {block.src ? (
        <AutoVideo src={block.src} poster={block.poster} className="size-full object-cover transition-transform duration-700 ease-out-expo group-hover:scale-[1.04]" />
      ) : (
        <img src={block.poster} alt="" loading="lazy" draggable={false} className="size-full object-cover transition-transform duration-700 ease-out-expo group-hover:scale-[1.04]" />
      )}
      <span className="absolute inset-0 bg-gradient-to-t from-deep/85 via-deep/10 to-transparent" />
      <span className="absolute left-1/2 top-1/2 flex size-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-rose text-cream shadow-[0_14px_40px_-8px_rgba(240,40,110,0.9)] transition-transform duration-300 group-hover:scale-110">
        <Play size={30} weight="fill" />
      </span>
      <span className="absolute inset-x-4 bottom-3 flex items-end justify-between gap-3">
        <span className="font-display text-2xl uppercase leading-none">{block.title}</span>
        {block.clipSeconds ? (
          <span className="whitespace-nowrap rounded-full bg-deep/80 px-3 py-1 text-xs font-semibold text-cream/90 backdrop-blur">{Math.round(block.clipSeconds / 60)} min no site</span>
        ) : (
          block.duration && <span className="whitespace-nowrap rounded-full bg-deep/80 px-3 py-1 text-xs font-semibold text-cream/90 backdrop-blur">Completo {block.duration}</span>
        )}
      </span>
    </button>
  );
}

/** A banda de pagode da marca: vídeo principal, blocos do show em esteira e o botão para contratar. */
export function Band() {
  const [mainOpen, setMainOpen] = useState(false);
  const [block, setBlock] = useState<BandBlock | null>(null);
  const [kitOpen, setKitOpen] = useState(false);
  const closeMain = useCallback(() => setMainOpen(false), []);
  const closeBlock = useCallback(() => setBlock(null), []);
  const closeKit = useCallback(() => setKitOpen(false), []);
  const openKit = useCallback(() => setKitOpen(true), []);
  const hasVideo = Boolean(BAND.src || BAND.youtube);
  const blocks = BAND.blocks ?? [];

  return (
    <section id="banda" className="relative overflow-clip bg-night-2 py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-flame">Pagode ao vivo</p>
              <h2 className="mt-3 font-display text-[clamp(2.8rem,8vw,6.5rem)] uppercase leading-[0.95] tracking-tight text-balance">
                Agora tem <span className="text-rose">banda</span>
              </h2>
              <p className="mt-5 max-w-md text-lg leading-relaxed text-cream/85">
                Pagode com o clima do Sun, Bar &amp; Love. <span className="whitespace-nowrap">Aperte o play e escute.</span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <HireButton location="banda_topo" />
              <PresskitButton location="banda_topo" onOpen={openKit} />
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.1} className="mt-10">
          <button
            type="button"
            onClick={() => {
              track("band_play", { has_video: hasVideo });
              setMainOpen(true);
            }}
            aria-label={hasVideo ? "Assistir à banda tocando" : "Vídeo da banda, em breve"}
            className="group relative block aspect-video w-full overflow-hidden rounded-card ring-1 ring-cream/15"
          >
            {BAND.src ? (
              <AutoVideo
                src={BAND.src}
                poster={BAND.poster ?? FALLBACK_POSTER}
                className="size-full object-cover transition-transform duration-700 ease-out-expo group-hover:scale-[1.03]"
              />
            ) : (
              <img
                src={BAND.poster ?? FALLBACK_POSTER}
                alt=""
                loading="lazy"
                draggable={false}
                className="size-full object-cover transition-transform duration-700 ease-out-expo group-hover:scale-[1.03]"
              />
            )}
            {!BAND.poster && (
              <span className="absolute left-1/2 top-1/2 w-[34%] -translate-x-1/2 -translate-y-1/2 opacity-90">
                <Sun />
              </span>
            )}
            <span className="absolute inset-0 bg-gradient-to-t from-deep/60 via-transparent to-transparent" />
            <span className="absolute left-1/2 top-1/2 flex size-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-rose text-cream shadow-[0_14px_40px_-8px_rgba(240,40,110,0.9)] transition-transform duration-300 group-hover:scale-110 group-active:scale-95 md:size-24">
              <Play size={40} weight="fill" />
            </span>
            {hasVideo ? (
              <span className="absolute bottom-4 left-4 rounded-full bg-deep/80 px-4 py-1.5 text-sm font-semibold text-cream backdrop-blur">
                Toque para ouvir com som
              </span>
            ) : (
              <span className="absolute bottom-4 left-4 rounded-full bg-deep/80 px-4 py-1.5 text-sm font-semibold text-sun backdrop-blur">
                Vídeo em breve
              </span>
            )}
          </button>
        </Reveal>
      </div>

      {blocks.length > 0 && (
        <div className="mt-14">
          <div className="mx-auto mb-6 max-w-6xl px-5 md:px-8">
            <Reveal>
              <h3 className="font-display text-3xl uppercase leading-tight md:text-4xl">Blocos do show</h3>
              <p className="mt-2 max-w-xl text-cream/80">Passe pelos blocos, toque para assistir e escolha o repertório da sua festa.</p>
              <AudiovisualButton location="banda_blocos" className="mt-5" />
            </Reveal>
          </div>
          <Conveyor
            items={blocks}
            getKey={(b) => b.id}
            renderItem={(b, { clone, start }) => <BlockCard block={b} onOpen={setBlock} clone={clone} start={start} />}
            stepGuess={420}
            paused={!!block || mainOpen || kitOpen}
            label="Blocos do show da banda"
            prevLabel="Blocos anteriores"
            nextLabel="Próximos blocos"
          />
        </div>
      )}

      <div className="mx-auto mt-14 flex max-w-6xl flex-wrap items-center justify-between gap-5 px-5 md:px-8">
        <p className="max-w-md font-display text-2xl uppercase leading-tight md:text-3xl">Nossa banda</p>
        <div className="flex flex-wrap items-center gap-3">
          <HireButton location="banda_rodape" />
          <PresskitButton location="banda_rodape" onOpen={openKit} />
        </div>
      </div>

      <Modal open={mainOpen} onClose={closeMain} label={BAND.title} panelClass="max-w-4xl">
        {mainOpen && <VideoPlayer title={BAND.title} poster={BAND.poster ?? FALLBACK_POSTER} src={BAND.src} youtube={BAND.youtube} landscape />}
      </Modal>

      <Modal open={kitOpen} onClose={closeKit} label="Presskit da Banda Sun, Bar & Love" panelClass="max-w-5xl">
        {kitOpen && <PresskitViewer />}
      </Modal>

      <Modal open={!!block} onClose={closeBlock} label={block ? `${BAND.title}: ${block.title}` : BAND.title} panelClass="max-w-4xl">
        {block && (
          <div>
            <VideoPlayer title={`${BAND.title}: ${block.title}`} poster={block.poster} src={block.src} youtube={block.youtube} endSeconds={block.clipSeconds} landscape />
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 md:p-5">
              <p className="font-display text-2xl uppercase leading-tight">{block.title}</p>
              <div className="flex flex-wrap items-center gap-3">
                {block.youtube && <AudiovisualButton location="banda_modal" />}
                {block.fullUrl && !block.youtube && (
                  <a
                    href={block.fullUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => track("band_block_full_click", { block: block.id })}
                    className="inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-cream/40 px-6 text-[15px] font-semibold transition hover:bg-cream/10 active:scale-[0.97]"
                  >
                    {block.youtube ? "Assistir completo no YouTube" : "Assistir o bloco completo"} <ArrowUpRight size={18} />
                  </a>
                )}
                <HireButton location="banda_bloco" />
              </div>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}
