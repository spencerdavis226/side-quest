import type {
  CardDefinition,
  DragonMove,
  PartyState,
  QuestState,
} from "../../game/types";
import { healAmount, isBossCard } from "../../game/engine";
import { heartCount, type CrawlTheme } from "../crawlTheme";
import { TypeMark } from "../LeagueMarks";
import { CrawlIcon } from "./shared";

/** The dragon's move a lair fight's face shows, found by its rules (a face
 * may be Previous Card, a round behind the duel in play). */
function lairMoveShown(card: CardDefinition): DragonMove | undefined {
  const fight = card.lairFight;
  return fight
    ? [...fight.calm, ...fight.enraged].find((m) => m.rules === card.rules)
    : undefined;
}
/** The face shows the dragon's round in play and a hit would fell it: the
 * card adds "Everyone stands." (M19). */
export function everyoneStands(
  card: CardDefinition,
  party: PartyState | undefined,
  hits: number,
): boolean {
  const fight = card.lairFight;
  const duel = party?.duel;
  if (!fight || !duel || !hits || party!.hits + 1 < hits) return false;
  const now = duel.contest
    ? fight.enrage.rules
    : (duel.enraged ? fight.enraged : fight.calm)[duel.move]?.rules;
  return card.rules === now;
}

/** What a card in a crawl puts on the line, as wax seals in the card's
 * foot. Every seal is the same pill: what can go wrong on the left (hearts
 * lost, a jinx, and a boss's or ambush's swings), what it brings on the
 * right (an item or hearts back), each marked − or +. */
export function CardStakes({
  card,
  party,
  quest,
  hits = 0,
  theme,
  strike,
  target,
  resolved = false,
}: {
  card: CardDefinition;
  party: PartyState;
  /** The run, for a heal's net value (the run's heal bonus applied). */
  quest?: QuestState;
  hits?: number;
  theme: CrawlTheme;
  /** The roll to beat (`rollTarget`): `base` is the gross target shown on the
   * gem in the foot's right corner, and `bonus` is the active d20 modifier
   * shown beside it before the roll resolves. */
  target?: {
    target: number;
    base: number;
    bonus: number;
    count: number;
    sides: number;
  } | null;
  /** True once the card's roll result is shown on the face (its modifier is
   * already printed in the result equation). */
  resolved?: boolean;
  /** A strike's matchup: it costs hearts only when it is lost (against the
   * starter's type). */
  strike?: "advantage" | "disadvantage" | "even";
}) {
  const damage = card.strike
    ? strike === "disadvantage" && card.damage
    : card.battle && card.damage;
  const gain = card.reward?.loot ?? (card.reward?.heal ? "heal" : null);
  // Every heal shows what it brings back with the run's bonus (owner,
  // 2026-11-15).
  const heal = card.reward?.heal ? healAmount(card.reward.heal, quest) : 0;
  // Tonight's omen is a boon too, but its card says so in words; a boss or
  // an elite offers its spoils.
  const trinket = card.spoils?.length
    ? card.spoils.map((b) => b.name).join(" or ")
    : card.encounter !== "omen"
      ? card.boon?.name
      : undefined;
  const jinx = card.jinx;
  // The rival's card (2026-11-15): the items a loss (or the card itself)
  // hands them.
  const takes = card.rival?.takes;
  // Rivals Phase 2: the duel is fought with what they took. Their tricks
  // still to play (shields show as the swings to land).
  const spent = party.rival?.arsenal ?? {};
  const arsenal =
    card.rival?.returns === "all" &&
    card.hits &&
    party.rival?.who === card.rival.who
      ? (["die", "draught", "smoke"] as const).filter(
          (item) =>
            party.rival!.took.includes(item) &&
            !(item === "die"
              ? spent.coin
              : item === "draught"
                ? spent.draught
                : spent.swung),
        )
      : [];
  const prizes = card.press?.prizes;
  // The dragon's move this round (The Quest 2.0): its own heart cost, win
  // or lose, read from the move the card's rules came from.
  const move = lairMoveShown(card);
  // A Pokémon a win adds to the team (2026-11-01): an egg, a Legendary.
  const joins = card.joins
    ? {
        name: card.joins.name ?? card.title,
        type: card.joins.type ?? card.type,
      }
    : null;
  if (
    !damage &&
    !move?.damage &&
    !gain &&
    !hits &&
    !trinket &&
    !jinx &&
    !takes &&
    !prizes &&
    !target &&
    !joins
  )
    return null;
  const d20 = target?.count === 1 && target.sides === 20;
  // A coin (The Quest 2.1): heads wins, so the gem names the face.
  const coin = target?.sides === 2;
  const boss = isBossCard(card);
  return (
    <span className="card-stakes">
      <span className="stake-group">
        {damage ? (
          <span
            className="stake stake-loss stake-gem"
            aria-label={`${card.strike ? "Costs" : "Losing costs"} ${heartCount(theme, damage)}`}
          >
            <b>−{damage}</b>
            <CrawlIcon name="heart" theme={theme} />
          </span>
        ) : null}
        {move?.damage ? (
          <span
            className="stake stake-loss stake-move"
            aria-label={`${move.name} costs ${heartCount(theme, move.damage)}, win or lose`}
          >
            <b>−{move.damage}</b>
            <CrawlIcon name="heart" theme={theme} />
          </span>
        ) : null}
        {takes ? (
          <span
            className="stake stake-loss stake-takes"
            aria-label={`${card.battle ? "Losing hands your rival" : "Your rival takes"} ${takes} of your items`}
          >
            <b>−{takes}</b>
            <CrawlIcon name="satchel" theme={theme} />
          </span>
        ) : null}
        {jinx && (
          <span
            className="stake stake-jinx"
            aria-label={`${card.battle ? "Losing lays" : "Lays"} a ${(theme.words.jinx?.name ?? "Jinx").toLowerCase()}: ${jinx.name}`}
          >
            <CrawlIcon name="jinx" theme={theme} />
          </span>
        )}
        {hits > 1 && (
          <span
            className="stake stake-hits"
            aria-label={`${boss ? theme.words.aBoss : theme.words.anAmbush}: ${party.hits} of ${hits} hits landed`}
          >
            {arsenal.length ? (
              // The duel's tricks in the swing seal's place, so the foot
              // keeps its width.
              <span
                className="stake-arsenal"
                role="img"
                aria-label={`They fight with your ${arsenal.map((i) => theme.loot[i].name).join(", ")}`}
              >
                {arsenal.map((item) => (
                  <CrawlIcon key={item} name={item} theme={theme} />
                ))}
              </span>
            ) : (
              <CrawlIcon name={boss ? "boss" : "ambush"} theme={theme} />
            )}
            <span className="stake-pips">
              {Array.from({ length: hits }, (_, i) => (
                <i key={i} className={i < party.hits ? "hit" : undefined} />
              ))}
            </span>
          </span>
        )}
      </span>
      <span className="stake-group">
        {gain === "heal" ? (
          <span
            className="stake stake-heal"
            aria-label={`Heals ${heal} ${theme.words.hearts}`}
          >
            <b>+{heal}</b>
            <CrawlIcon name="heart" theme={theme} />
          </span>
        ) : gain ? (
          <span
            className="stake stake-loot"
            aria-label={`${card.battle ? "Winning finds" : "Finds"} a ${theme.loot[gain].name}`}
          >
            <b>+</b>
            <CrawlIcon name={gain} theme={theme} />
          </span>
        ) : null}
        {prizes && (
          // Push your luck: every prize, the ones banked lit.
          <span
            className="stake stake-loot stake-prizes"
            aria-label={`Prizes, one a win: ${prizes.map((p) => theme.loot[p].name).join(", then ")}; ${party.press ?? 0} banked`}
          >
            <b>+</b>
            {prizes.map((p, i) => (
              <CrawlIcon
                key={i}
                name={p}
                theme={theme}
                className={i < (party.press ?? 0) ? "banked" : undefined}
              />
            ))}
          </span>
        )}
        {joins?.type && (
          <span
            className="stake stake-loot stake-joins"
            aria-label={`${hits > 1 ? "Felling it adds" : "Winning adds"} ${joins.name} to the team`}
          >
            <b>+</b>
            <TypeMark type={joins.type} />
          </span>
        )}
        {trinket && (
          <span
            className="stake stake-trinket"
            aria-label={`${hits > 1 ? "Felling it offers" : card.battle ? "Winning offers" : "Brings"} a trinket: ${trinket}`}
          >
            <b>+</b>
            <CrawlIcon name="trinket" theme={theme} />
          </span>
        )}
        {target && d20 && !resolved && target.bonus !== 0 && (
          <span
            className={`stake stake-bonus ${target.bonus > 0 ? "positive" : "negative"}`}
            aria-label={`${target.bonus > 0 ? "Plus" : "Minus"} ${Math.abs(target.bonus)} to the roll`}
          >
            <b>
              {target.bonus < 0 ? "−" : "+"}
              {Math.abs(target.bonus)}
            </b>
            <small>roll</small>
          </span>
        )}
        {target && (
          <span
            className="stake stake-target stake-gem"
            aria-label={
              coin
                ? "Flip heads to win"
                : `Roll ${target.base} or more${d20 ? "" : ` on ${target.count}d${target.sides}`} to win`
            }
          >
            {coin ? (
              <b>Heads</b>
            ) : (
              <>
                <b>{target.base}+</b>
                {!d20 && (
                  <small>
                    {target.count}d{target.sides}
                  </small>
                )}
              </>
            )}
          </span>
        )}
      </span>
    </span>
  );
}

