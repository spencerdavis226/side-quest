import {
  lazy,
  Suspense,
  useEffect,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import type {
  Loot,
  PokemonType,
  QuestState,
  SessionState,
} from "../../game/types";
import {
  type BagDrop,
  TEAM_SIZE,
  assistBonus,
  canUseLoot,
  cardMatchup,
  currentCard as currentCardOf,
  finaleCard,
  partyTeam,
  questRecord,
  rivalCut,
  rivalProfile,
  wantedBoss,
} from "../../game/engine";
import { crawlTheme, lootDoes, type CrawlTheme } from "../crawlTheme";
import { dragonStyle } from "../../presentation/dragon-colors";
import { BadgeCase, MatchupPanel, TypeEdges, TypeMark } from "../LeagueMarks";
import { pokemonTypes, typeStyle } from "../../presentation/pokemon-types";
import {
  CrawlIcon,
  EQUIPMENT,
  allyLine,
  gearIcon,
  isOmenBoon,
  loreFound,
  wornRules,
  type StripDialog,
} from "./shared";

// The map and the trophies' marks carry the Quest's emblem sprite: lazy, so
// it stays out of the first load (The Quest 2.1).
const QuestMap = lazy(() =>
  import("../QuestMap").then((m) => ({ default: m.QuestMap })),
);
const TrophyMark = lazy(() => import("../TrophyMark"));
// Rivals Phase 5: the rival's medallion, lazy like the trophies (its
// emblems stay out of the first-load chunk).
const RivalMedal = lazy(() => import("../RivalMedal"));

/** The rival's dialog (2026-11-15): who they are, the rule the table keeps
 * when they show up, how they are cutting in right now, what they hold and
 * how the meetings have gone. */
function RivalPanel({
  quest,
  theme,
}: {
  quest: QuestState;
  theme: CrawlTheme;
}) {
  const rival = quest.party?.rival;
  const profile = rivalProfile(quest)?.profile;
  if (!rival || !profile) return null;
  const cut = rivalCut(quest);
  return (
    <section className="crawl-rival">
      <p className="crawl-curse crawl-jinx">
        <Suspense fallback={<CrawlIcon name="ambush" theme={theme} />}>
          <RivalMedal who={rival.who} className="dialog-medal" />
        </Suspense>
        <strong>{profile.name}</strong>
        <span>{profile.ritual}</span>
      </p>
      {cut && (
        <p className="rival-cut">
          <strong>{cut.word}:</strong> {cut.line}
          {!cut.line.includes(cut.rule) && <small> {cut.rule}</small>}
        </p>
      )}
      <h3 className="bag-heading">
        Holding <small>{rival.took.length}</small>
      </h3>
      {rival.took.length ? (
        <ul
          className="bag-list rival-ledger"
          aria-label="What your rival holds"
        >
          {rival.took.map((item, i) => (
            <BagRow
              key={i}
              mark={<CrawlIcon name={item} theme={theme} />}
              name={theme.loot[item].name}
              detail="Yours. Beat them to take one back."
            />
          ))}
        </ul>
      ) : (
        <p className="bag-hint">Nothing of yours. Yet.</p>
      )}
      <p className="bag-hint">
        Beaten {rival.won}, lost to {rival.lost}. A lost meeting hands them what
        its card shows; a won one takes an item back.
      </p>
    </section>
  );
}

/** How the rival's story ended, from the run's deeds (Rivals Phase 5). */
function rivalEnding(deeds: string[], who: string): string {
  const has = (d: string) => deeds.includes(d);
  if (has("rival-turned")) return "Betrayed you";
  if (has("rival-left")) return "Went to watch the dragon";
  if (has("rival-saved")) return "Saved from the dragon";
  if (has("rival-abandoned")) return "Left to the dragon";
  if (has("rival-joined")) return "Joined the party";
  if (has("rival-beaten")) return "Beaten in the duel";
  if (has("rival-went-first")) return "Went into the lair first";
  if (has("rival-fled")) return "Fled with your things";
  if (has("rival-settled")) return "Debt settled in drinks";
  if (has("rival-skipped"))
    return who === "sensei" ? "Exam skipped" : "Walked past";
  return "Still out there";
}
/** The end screen's Nemesis panel (Rivals Phase 5): the rival's medallion,
 * the record, what they still hold, how it ended, and Sir Chad's stamp
 * over a dragon he "slew". */
export function NemesisPanel({
  quest,
  won,
}: {
  quest: QuestState;
  won: boolean;
}) {
  const rival = quest.party?.rival;
  const profile = rivalProfile(quest)?.profile;
  if (!rival || !profile) return null;
  const theme = crawlTheme(quest.packId);
  const deeds = quest.party?.deeds ?? [];
  const joined =
    deeds.includes("rival-joined") && !deeds.includes("rival-turned");
  // Sir Chad (`profile.credit`), still on the team when the dragon fell:
  // the stamp reads his ally card's full name.
  const creditor =
    won && joined && profile.credit
      ? (quest.party?.team ?? [])
          .map((id) => finaleCard(quest, id))
          .find((c) => c?.rival?.who === rival.who)?.ally?.name
      : undefined;
  return (
    <section className="nemesis" aria-label="Your nemesis">
      <h3 className="bag-heading">Nemesis</h3>
      <div className="nemesis-row">
        <Suspense fallback={<CrawlIcon name="ambush" theme={theme} />}>
          <RivalMedal
            who={rival.who}
            cracked={deeds.includes("rival-turned")}
            className="nemesis-medal"
          />
        </Suspense>
        <p className="nemesis-words">
          <strong>{profile.name}</strong>
          <span>{rivalEnding(deeds, rival.who)}</span>
          <small>
            Beaten {rival.won}, lost to {rival.lost}
            {rival.took.length
              ? `; still holding ${rival.took.map((i) => theme.loot[i].name).join(", ")}`
              : ""}
          </small>
        </p>
      </div>
      {creditor && (
        <p className="nemesis-credit" role="note">
          Slain by {creditor} <em>(allegedly)</em>
        </p>
      )}
    </section>
  );
}

type RunRecord = NonNullable<ReturnType<typeof questRecord>>;
/** One dialog's share of the run (`CrawlRecord`'s `part`). */
type RecordPart = "party" | StripDialog;

/** One row of the bag (2026-10-31 rebuild): a mark, a name over one short
 * line, and at most a Use button and a quiet x (Drop or Release). The x
 * only asks: the row turns into the question with Keep and the verb, and
 * settles back after four seconds. */
function BagRow({
  mark,
  name,
  badge,
  detail,
  use,
  drop,
  className,
}: {
  mark: ReactNode;
  name: string;
  badge?: ReactNode;
  detail: ReactNode;
  use?: { label: string; onUse: () => void };
  drop?: { verb: string; onConfirm: () => void };
  className?: string;
}) {
  const [sure, setSure] = useState(false);
  useEffect(() => {
    if (!sure) return;
    const timer = setTimeout(() => setSure(false), 4000);
    return () => clearTimeout(timer);
  }, [sure]);
  const verb = drop?.verb.toLowerCase();
  return (
    <li
      className={`bag-row satchel-slot${sure ? " asking" : ""}${className ? ` ${className}` : ""}`}
    >
      <span className="bag-mark">{mark}</span>
      {sure ? (
        <span className="bag-question">
          {drop!.verb} {name}?
        </span>
      ) : (
        <span className="bag-text">
          <span className="bag-name">
            <strong>{name}</strong>
            {badge}
          </span>
          <span className="bag-detail">{detail}</span>
        </span>
      )}
      <span className="bag-actions">
        {sure && drop ? (
          <>
            <button className="bag-action quiet" onClick={() => setSure(false)}>
              Keep
            </button>
            <button
              className="bag-action danger"
              aria-label={`Yes, ${verb} ${name}`}
              onClick={drop.onConfirm}
            >
              {drop.verb}
            </button>
          </>
        ) : (
          <>
            {use && (
              <button
                className="bag-action primary satchel-use"
                onClick={use.onUse}
              >
                {use.label}
              </button>
            )}
            {drop && (
              <button
                className="bag-action bag-x"
                aria-label={`${drop.verb} ${name}`}
                onClick={(event) => {
                  event.currentTarget.focus();
                  setSure(true);
                }}
              >
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M4 4l8 8M12 4l-8 8" />
                </svg>
              </button>
            )}
          </>
        )}
      </span>
    </li>
  );
}

/** The run so far, for the satchel dialog and the end screens: the hearts,
 * the satchel (a draught can be drunk from here), a jinx, and on the end
 * screens each floor with its rooms faced and its boss. */
export function CrawlRecord({
  record,
  theme,
  session,
  onUse,
  onDrop,
  part,
}: {
  record: RunRecord;
  theme: CrawlTheme;
  session?: SessionState | null;
  onUse?: (item: Loot) => void;
  /** Throw an item out, or let a caught Pokémon go (2026-10-27). */
  onDrop?: (drop: BagDrop) => void;
  /** In play, each dialog shows its own part: the party (hearts, the
   * adventurer or starter, boons), the satchel, the League's badges, or one
   * thing on the party (a jinx, a type matchup). The end
   * screens show everything. */
  part?: RecordPart;
}) {
  const show = (p: RecordPart) => !part || part === p;
  const party = record.party!;
  const { words } = theme;
  const quest = session?.quest;
  const team = partyTeam(quest);
  const allies = team.some((m) => m.ally);
  // The dragon's lore found so far (The Quest 2.0 Phase 4).
  const lore = quest ? loreFound(quest) : null;
  // The boss waiting at the bottom of this floor, while the run is on.
  const wanted =
    quest && !party.wiped && !record.won && words.wanted
      ? wantedBoss(quest)
      : undefined;
  const floors: {
    name: string;
    rooms: number;
    of: number;
    boss?: string;
    wanted?: string;
    piece?: string;
  }[] = [];
  for (const [i, stage] of record.stages.entries()) {
    const kind = stage.kind;
    // A run's omens open it and a landing is a pause: neither is a floor.
    // Nor is a lone card with no fight (the Quest's King's Summons).
    if (stage.omen || kind === "rest") continue;
    if (kind === "set-piece" && !stage.fight) continue;
    // An echo (Phase 6) is no floor, dealt or not.
    if (stage.optional) continue;
    const last = floors[floors.length - 1];
    // A boss closes the floor before it; one that follows a set piece or
    // another boss (Last Call, the League's gauntlet) stands on its own.
    if (stage.boss && last && !last.piece && !last.boss && !last.wanted) {
      last.boss = stage.cards[0]?.title;
      if (!last.boss && wanted && quest!.stages[i].cards.includes(wanted))
        last.wanted = wanted.title;
    } else if (stage.size === 1 && (stage.boss || kind === "set-piece"))
      floors.push({
        name: stage.label,
        rooms: stage.cards.length,
        of: 1,
        piece: stage.cards[0]?.title ?? "Not yet reached",
      });
    else
      floors.push({
        name: stage.label,
        rooms: stage.cards.length,
        of: stage.size,
      });
  }
  const jinx = record.jinx?.jinx;
  // Pub Crawl's end screens (2026-10-25): the trophy wall and the tab stand
  // in for the adventurer's and trinkets' panels.
  const ending = !session && !!words.trophies && !!words.tab;
  // Gear (weapon, armor, trinkets) lives in the bag beside the items and
  // caught Pokémon; tonight's omen stays with the party (2026-11-01, owner).
  const omens = record.boons.filter((b) => isOmenBoon(b));
  const gear = record.boons.filter((b) => !isOmenBoon(b));
  const kinds = (team.length > 0 ? 1 : 0) + (gear.length > 0 ? 1 : 0);
  return (
    <div className="crawl-record">
      {show("party") && (
        <div
          className="crawl-hearts"
          role="img"
          aria-label={`${words.Hearts}: ${party.hearts} of ${party.max}`}
          // One row up to twelve; an omen's extra hearts split into two even
          // rows.
          style={
            {
              "--per-row":
                party.max > 12 ? Math.ceil(party.max / 2) : party.max,
            } as CSSProperties
          }
        >
          {Array.from({ length: party.max }, (_, i) => (
            <CrawlIcon
              key={i}
              name="heart"
              theme={theme}
              className={i < party.hearts ? "full" : "spent"}
            />
          ))}
        </div>
      )}
      {part === "matchup" &&
        session &&
        (() => {
          const card = currentCardOf(session);
          const m = cardMatchup(session.quest, card);
          return m?.edge && record.form ? (
            <MatchupPanel matchup={m} card={card} starter={record.form.title} />
          ) : null;
        })()}
      {ending && (
        <TrophyWall record={record} theme={theme} label={words.trophies!} />
      )}
      {ending && (
        <RunTab
          record={record}
          theme={theme}
          label={words.tab!}
          rooms={floors
            .filter((f) => !f.piece)
            .reduce((n, f) => n + f.rooms, 0)}
        />
      )}
      {/* The map (The Quest 2.0 Phase 5), in play. */}
      {show("party") && !ending && quest?.packId === "dungeon" && (
        <section className="crawl-map-section">
          <Suspense fallback={<div className="quest-map-wait" />}>
            <QuestMap quest={quest} />
          </Suspense>
        </section>
      )}
      {show("party") && !ending && record.form && (
        <FormPanel form={record.form} theme={theme} />
      )}
      {show("party") && !ending && omens.length > 0 && (
        <ul className="crawl-boons" aria-label={words.trinkets}>
          {omens.map((b) => (
            <li key={b.key} className="crawl-omen boon-omen">
              <CrawlIcon name="omen" theme={theme} />
              <strong>{b.boon.name}</strong>
              <span>{b.boon.rules}</span>
            </li>
          ))}
        </ul>
      )}
      {show("badges") && words.badges && record.badges.of > 0 && (
        <BadgeCase
          record={record}
          packId={session?.quest?.packId ?? "pokemon"}
          label={words.badges}
        />
      )}
      {show("badges") && words.badgesNote && record.badges.of > 0 && (
        <p className="crawl-note">{words.badgesNote}</p>
      )}
      {show("jinx") && jinx && words.jinx && !record.won && !party.wiped && (
        <p className="crawl-curse crawl-jinx">
          <CrawlIcon name="jinx" theme={theme} />
          <strong>
            {words.jinx.name}: {jinx.name}
          </strong>
          <span>
            {jinx.rule} Lasts {words.jinx.lasts}.
          </span>
        </p>
      )}
      {part === "rival" && quest && <RivalPanel quest={quest} theme={theme} />}
      {show("lore") && lore && (
        <section className="crawl-lore">
          <p className="bag-hint">
            Each lore is an edge on one swing at {lore.dragon}: the first swings
            are rolled twice and the better kept.
          </p>
          <ol className="lore-lines">
            {[0, 1, 2].map((i) => (
              <li key={i} className={i < lore.lines.length ? "found" : ""}>
                <CrawlIcon name="lore" theme={theme} />
                <span>{lore.lines[i] ?? "Not yet found."}</span>
              </li>
            ))}
          </ol>
        </section>
      )}
      {show("satchel") && !party.wiped && !record.won && (
        <div className="bag">
          {team.length > 0 && (
            <section className="bag-section">
              <h3 className="bag-heading">
                {allies ? "Allies" : "Team"}{" "}
                <small>
                  {team.length} of {TEAM_SIZE}
                </small>
              </h3>
              <p className="bag-hint">
                {allies
                  ? "Send one into a d20 fight of its calling. Lose and it dies. At zero hearts, one dies in your place."
                  : "Send one into a d20 battle its type beats (Normal: any it doesn’t lose to, one less). Lose and it faints."}
              </p>
              <ul
                className="bag-list crawl-team"
                aria-label={allies ? "Allies" : "Caught Pokémon"}
              >
                {team.map((m) => (
                  <BagRow
                    key={m.id}
                    mark={
                      m.type ? (
                        <TypeMark type={m.type} />
                      ) : (
                        <CrawlIcon name="ally" theme={theme} />
                      )
                    }
                    name={m.title}
                    badge={
                      <span
                        className="bag-bonus"
                        aria-label={`+${assistBonus(m, quest)} to the roll`}
                      >
                        +{assistBonus(m, quest)}
                      </span>
                    }
                    detail={
                      m.ally ? (
                        allyLine(m.ally)
                      ) : m.type ? (
                        <span
                          className="bag-type"
                          style={typeStyle(m.type) as CSSProperties}
                        >
                          {pokemonTypes[m.type].name}
                        </span>
                      ) : (
                        "Caught"
                      )
                    }
                    drop={
                      onDrop && {
                        verb: m.ally ? "Dismiss" : "Release",
                        onConfirm: () => onDrop({ caught: m.id }),
                      }
                    }
                  />
                ))}
              </ul>
            </section>
          )}
          {gear.length > 0 && (
            <section className="bag-section">
              <h3 className="bag-heading">
                Gear <small>{gear.length}</small>
              </h3>
              <ul className="bag-list crawl-gear" aria-label="Gear">
                {gear.map((b) => (
                  <BagRow
                    key={b.key}
                    mark={<CrawlIcon name={gearIcon(b.boon)} theme={theme} />}
                    name={b.boon.name}
                    badge={
                      b.boon.slot ? (
                        <span className="bag-slot">
                          {(theme.equipment ?? EQUIPMENT).slots[b.boon.slot]}
                        </span>
                      ) : undefined
                    }
                    detail={wornRules(b.boon)}
                  />
                ))}
              </ul>
            </section>
          )}
          <section className="bag-section">
            {kinds > 0 && (
              <h3 className="bag-heading">
                Items{" "}
                <small>
                  {party.loot.length} of {record.satchel}
                </small>
              </h3>
            )}
            <ul className="bag-list satchel" aria-label={words.Satchel}>
              {Array.from({ length: record.satchel }, (_, i) => {
                const item = party.loot[i];
                if (!item)
                  return (
                    <li key={i} className="bag-row satchel-slot empty">
                      <span className="bag-mark" aria-hidden="true" />
                      <span className="bag-detail">Empty</span>
                    </li>
                  );
                // The draught and the candy are used from here; the others
                // work on the card in play, or on their own.
                const usable =
                  !!session &&
                  !!onUse &&
                  (item === "draught" || item === "candy") &&
                  canUseLoot(session, item);
                return (
                  <BagRow
                    key={i}
                    mark={<CrawlIcon name={item} theme={theme} />}
                    name={theme.loot[item].name}
                    detail={lootDoes(theme, item, session?.quest)}
                    use={
                      usable
                        ? {
                            label: item === "candy" ? theme.eat : theme.drink,
                            onUse: () => onUse!(item),
                          }
                        : undefined
                    }
                    drop={
                      onDrop && {
                        verb: "Drop",
                        onConfirm: () => onDrop({ item }),
                      }
                    }
                  />
                );
              })}
            </ul>
          </section>
        </div>
      )}
      {/* The run floor by floor, on the end screens only: in play, the
          stage banners already name each floor and its boss. */}
      {!session && (
        <ol className="crawl-floors">
          {floors.map((floor) => (
            <li
              key={floor.name}
              className={
                floor.boss ? "cleared" : floor.rooms ? "reached" : undefined
              }
            >
              <strong>{floor.name}</strong>
              <span>
                {floor.piece
                  ? floor.piece
                  : floor.rooms
                    ? `${floor.rooms} of ${floor.of} ${words.rooms}`
                    : "Not yet reached"}
                {floor.boss && (
                  <>
                    {" · "}
                    <em>{floor.boss}</em>
                  </>
                )}
                {floor.wanted && words.wanted && (
                  <>
                    {" · "}
                    <span className="crawl-wanted">
                      {words.wanted}: {floor.wanted}
                    </span>
                  </>
                )}
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/** Pub Crawl's trophy wall (2026-10-25): one medallion for each fight
 * dealt until it fell, in run order. A fallen one is gold and named; one
 * not yet beaten is an empty socket, so nothing ahead is spoiled. */
function TrophyWall({
  record,
  theme,
  label,
}: {
  record: RunRecord;
  theme: CrawlTheme;
  label: string;
}) {
  const trophies = record.stages.filter((st) => st.trophy);
  const won = trophies.filter((st) => st.cards.length).length;
  return (
    <section
      className="trophy-wall"
      aria-label={`${label}: ${won} of ${trophies.length}`}
      style={{ "--trophies": trophies.length } as CSSProperties}
    >
      <h2>
        {label}{" "}
        <small>
          {won} of {trophies.length}
        </small>
      </h2>
      <ol>
        {trophies.map((st) => {
          const fell = st.cards[0];
          return (
            <li key={st.label} className={fell ? "won" : "empty"}>
              <span
                className={`trophy-medal${fell?.lairFight ? " dragon" : ""}`}
                aria-hidden="true"
                style={
                  fell?.lairFight
                    ? (dragonStyle(fell.id) as CSSProperties)
                    : undefined
                }
              >
                {fell ? (
                  // The Quest 2.1: the boss's own mark, from a lazy chunk;
                  // the plain mark until it loads.
                  <Suspense
                    fallback={
                      <CrawlIcon
                        name={st.boss ? "boss" : "ambush"}
                        theme={theme}
                      />
                    }
                  >
                    <TrophyMark
                      card={fell}
                      fallback={
                        <CrawlIcon
                          name={st.boss ? "boss" : "ambush"}
                          theme={theme}
                        />
                      }
                    />
                  </Suspense>
                ) : (
                  "?"
                )}
              </span>
              <span className="trophy-name">{fell ? fell.title : "?"}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** Pub Crawl's tab (2026-10-25): the run on one receipt, for the table's
 * screenshot. Everything comes from the save; nothing new is kept. */
function RunTab({
  record,
  theme,
  label,
  rooms,
}: {
  record: RunRecord;
  theme: CrawlTheme;
  label: string;
  rooms: number;
}) {
  const party = record.party!;
  const form = record.form;
  // The adventurer's line as far as it levelled.
  const taken = form
    ? [
        form.card.title,
        ...(form.card.evolves ?? [])
          .slice(0, party.form ?? 0)
          .map((e) => e.title),
      ]
    : [];
  // Tonight's omen is the one boon that is neither gear nor a trinket; a
  // class's starting gear (2026-10-25) comes from an omen card too.
  const omen = record.boons.find((b) => isOmenBoon(b));
  const trinkets = record.boons.filter((b) => !isOmenBoon(b));
  const rows: [string, string][] = [
    ...(taken.length
      ? [["Adventurer", taken.join(" → ")] as [string, string]]
      : []),
    ...(omen ? [["Tonight's omen", omen.boon.name] as [string, string]] : []),
    ["Rooms", String(rooms)],
    [
      "Trinkets",
      trinkets.length ? trinkets.map((t) => t.boon.name).join(", ") : "None",
    ],
    [theme.words.Hearts, `${party.hearts} of ${party.max}`],
  ];
  return (
    <section className="run-tab" aria-label={label}>
      <h2>{label}</h2>
      <dl>
        {rows.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** The starter or adventurer it is now (owner, 2026-10-17), with its
 * perk. A League starter wears its type (2026-10-25: one for the run): the
 * medallion, a tint, its type named under it, and the types it is strong
 * and weak against, so the table can plan ahead. */
function FormPanel({
  form,
  theme,
}: {
  form: { title: string; rules: string; type?: PokemonType };
  theme: CrawlTheme;
}) {
  const type = theme.words.badges ? form.type : undefined;
  if (!type)
    return (
      <p className="crawl-omen">
        <CrawlIcon name="adventurer" theme={theme} />
        <strong>{form.title}</strong>
        <span className="omen-rules">{form.rules}</span>
      </p>
    );
  return (
    <div
      className={`crawl-omen typed-omen type-${type}`}
      style={typeStyle(type) as CSSProperties}
    >
      <TypeMark type={type} />
      <strong>{form.title}</strong>
      <span className="omen-rules">{form.rules}</span>
      <small className="type-chips">
        <span className="type-chip" style={typeStyle(type) as CSSProperties}>
          {pokemonTypes[type].name}
        </span>
      </small>
      <TypeEdges type={type} />
    </div>
  );
}

/** The seals a crawl card wears, and the standing d20 rule, explained: touch
 * has no hover, so the guide spells them out. */
export function SealLegend({ theme }: { theme: CrawlTheme }) {
  return (
    <dl className="crawl-legend" aria-label="The seals on a card">
      <div>
        <dt className="stake stake-loss stake-gem">
          <b>−2</b>
          <CrawlIcon name="heart" theme={theme} />
        </dt>
        <dd>{theme.legend[0]}</dd>
      </div>
      {/* The gross roll total to beat, bottom right on a fight. */}
      <div>
        <dt className="stake stake-target stake-gem">
          <b>11+</b>
        </dt>
        <dd>Total needed to win, after roll bonuses.</dd>
      </div>
      <div>
        <dt className="stake stake-bonus positive">
          <b>+2</b>
          <small>roll</small>
        </dt>
        <dd>Added to or taken from your d20 roll.</dd>
      </div>
      <div>
        <dt className="stake stake-hits">
          <CrawlIcon name="boss" theme={theme} />
          <span className="stake-pips">
            <i className="hit" />
            <i />
          </span>
        </dt>
        <dd>{theme.legend[1]}</dd>
      </div>
      <div>
        <dt className="stake stake-loot">
          <b>+</b>
          <CrawlIcon name="die" theme={theme} />
        </dt>
        <dd>{theme.legend[2]}</dd>
      </div>
      {theme.legendMore?.trinket && (
        <div>
          <dt className="stake stake-trinket">
            <b>+</b>
            <CrawlIcon name="trinket" theme={theme} />
          </dt>
          <dd>{theme.legendMore.trinket}</dd>
        </div>
      )}
      {theme.legendMore?.jinx && (
        <div>
          <dt className="stake stake-jinx">
            <CrawlIcon name="jinx" theme={theme} />
          </dt>
          <dd>{theme.legendMore.jinx}</dd>
        </div>
      )}
      {/* The standing rule on a d20, the crawl's natural 20 and 1. */}
      <div>
        <dt className="stake stake-natural">
          <b>20</b>
        </dt>
        <dd>{theme.naturals[0]}</dd>
      </div>
      <div>
        <dt className="stake stake-loss">
          <b>1</b>
        </dt>
        <dd>{theme.naturals[1]}</dd>
      </div>
    </dl>
  );
}
