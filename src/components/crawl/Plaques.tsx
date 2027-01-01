import type { ReactNode } from "react";
import type {
  Boon,
  CardDefinition,
  Loot,
  Offer,
  QuestState,
  SessionState,
} from "../../game/types";
import {
  PRESS_STEP,
  RIVAL_DRINKS,
  awaitingInvoice,
  canHush,
  canPayInvoice,
  canUseLoot,
  catchReplaces,
  currentCard as currentCardOf,
  isLasting,
  offerHeal,
  payOffItem,
  replaces,
  sendInEffect,
} from "../../game/engine";
import {
  crawlTheme,
  heartCount,
  lootDoes,
  type CrawlIconName,
  type CrawlTheme,
} from "../crawlTheme";
import { TypeMark } from "../LeagueMarks";
import { Modal } from "../UI";
import type { ExtraShape } from "../extras";
import { CrawlIcon, EQUIPMENT, gearIcon, wornRules } from "./shared";

/** A merchant's ware or a fork's door, as a plaque at the card's foot: what
 * it brings (an item, or an elite behind the door), its price in hearts, and
 * its label. A price the party can't pay leaves the plaque dimmed. */
export function OfferPlaque({
  offer,
  index,
  can,
  onTake,
  theme,
  branch,
  debt,
  quest,
}: {
  offer: Offer;
  index: number;
  can: boolean;
  onTake: (index: number, branch?: number) => void;
  theme: CrawlTheme;
  /** The run, for the heal's net value (`offerHeal`). */
  quest?: QuestState;
  /** Gary's debt in drinks, for his "Pay up" plaque (Rivals Phase 3). */
  debt?: number;
  /** One of a branching starter's forms, on its own evolve plaque. */
  branch?: { name: string; index: number };
}) {
  // A branch plaque names its form, with its price ("drink 3") under the
  // name: four across leave no room for the whole label ("Evolve · drink 3"),
  // and its mark already says it evolves. A heal says how many hearts it
  // brings back.
  const price = branch ? offer.label.split(" · ")[1] : undefined;
  const heal = offerHeal(quest, offer, branch?.index);
  // A label with its price in it ("Search · drink 2") shows the price on
  // the line under the name, like every other price (2026-11-15): the name
  // alone wraps cleanly, never "Search · / drink 2".
  const [said, tag] = branch
    ? [undefined, undefined]
    : (offer.label.split(" · ", 2) as [string, string?]);
  const extra = branch
    ? undefined
    : offer.heal
      ? `+${heartCount(theme, heal)}`
      : offer.settle
        ? `drink ${debt ?? 1}`
        : offer.coinJoin
          ? "flip a coin"
          : undefined;
  const under = branch
    ? (price ?? offer.label)
    : [tag, extra].filter(Boolean).join(" · ") || undefined;
  // Plaques that do more (The Quest 2.0 Phases 3 and 4): gear, a dragon
  // lore, an ally; a plaque's curse names itself in its label's seal.
  const icon: CrawlIconName | null = offer.settle
    ? "satchel"
    : offer.loot
      ? offer.loot
      : offer.route !== undefined
        ? "door"
        : offer.boon
          ? gearIcon(offer.boon)
          : offer.lore
            ? "lore"
            : offer.recruit
              ? "ally"
              : offer.elite
                ? "elite"
                : offer.evolve
                  ? "adventurer"
                  : offer.heal
                    ? "heart"
                    : null;
  const brings = offer.settle
    ? `drink ${debt ?? 1} and everything comes back`
    : offer.loot
      ? `a ${theme.loot[offer.loot].name}`
      : offer.route !== undefined
        ? `the road to ${offer.label.replace(/^The /, "the ")}`
        : offer.boon
          ? offer.boon.name
          : offer.lore
            ? "a dragon lore"
            : offer.recruit
              ? "an ally"
              : offer.elite
                ? theme.words.elite
                : offer.evolve
                  ? !can
                    ? `${theme.words.grows.who} is ${theme.words.grows.done}`
                    : branch
                      ? `${theme.words.grows.who} ${theme.words.grows.verb} into ${branch.name}`
                      : `${theme.words.grows.who} ${theme.words.grows.verb}`
                  : offer.heal
                    ? `${heal} ${theme.words.hearts} back`
                    : "nothing";
  return (
    <button
      className={`card-choice-option offer-plaque ${offer.elite ? "offer-loud" : icon ? "offer-buy" : "offer-pass"}`}
      style={{ animationDelay: `${index * 70}ms` }}
      disabled={!can}
      aria-label={`${branch ? `${branch.name}${price ? ` · ${price}` : ""}` : offer.label}${offer.cost ? `, ${heartCount(theme, offer.cost)}` : ""}: ${brings}`}
      onClick={() => onTake(index, branch?.index)}
    >
      <span className="offer-goods" aria-hidden="true">
        {icon ? (
          <CrawlIcon name={icon} theme={theme} />
        ) : (
          <CrawlIcon name="door" theme={theme} className="offer-plain" />
        )}
      </span>
      <span className="offer-label">
        <span className="offer-name">{branch ? branch.name : said}</span>
        {/* The price line (2026-11-15): what it costs in hearts, then what
            it asks or brings, under the name, so the name's row is only
            its mark and its words (owner: "Follo / w them" beside a heart
            seal). */}
        {(under || offer.cost) && (
          <small className="offer-price">
            {offer.cost ? (
              <span className="offer-cost">
                <CrawlIcon name="heart" theme={theme} />−{offer.cost}
              </span>
            ) : null}
            {under}
          </small>
        )}
      </span>
    </button>
  );
}

/** Items the party can use on the card in play, offered as plaques at the
 * card's foot: a smoke bomb before a fight, a loaded die after a lost roll.
 * The draught waits in the satchel (the meter). */
export function usableItems(s: SessionState): Loot[] {
  return (["smoke", "die", "round"] as const).filter((item) =>
    canUseLoot(s, item),
  );
}
function LootPlaque({
  item,
  onUse,
  theme,
}: {
  item: Loot;
  onUse: (item: Loot) => void;
  theme: CrawlTheme;
}) {
  return (
    <button
      className={`card-choice-option loot-plaque loot-${item}`}
      aria-label={`Use the ${theme.loot[item].name}: ${lootDoes(theme, item, undefined)}`}
      onClick={() => onUse(item)}
    >
      <CrawlIcon name={item} theme={theme} />
      <span>
        {item === "smoke"
          ? theme.flee
          : item === "round"
            ? theme.pass
            : theme.reroll}
      </span>
    </button>
  );
}

/** Pokémon League (2026-10-25): a beaten wild Pokémon, caught for a drink
 * or let go. A full team names the teammate a catch lets go. */
export function CatchPlaques({
  session,
  onCatch,
  onRelease,
  theme,
  picker,
}: {
  session: SessionState;
  onCatch: () => void;
  onRelease: () => void;
  theme: CrawlTheme;
  /** With a better ball in the bag (2026-11-01): the plaque that opens the
   * sheet of balls, in place of the Poké Ball's. */
  picker?: ReactNode;
}) {
  const card = currentCardOf(session);
  const old = catchReplaces(session.quest);
  // A throw (2026-10-27) names the number to beat; a card from a save before
  // it is caught for a drink.
  const need = card.catchRate;
  return (
    <>
      {picker ?? (
        <button
          className="card-choice-option offer-plaque offer-buy catch-plaque"
          aria-label={
            need
              ? `Throw a ball at ${card.title}: roll d20, ${need} or more catches it${old ? `, and ${old.title} goes` : ""}`
              : `Catch ${card.title}: drink 1${old ? `, and ${old.title} goes` : ""}`
          }
          onClick={onCatch}
        >
          <span className="offer-goods" aria-hidden="true">
            <CrawlIcon name="heart" theme={theme} />
          </span>
          <span className="offer-label">
            <span className="offer-name">
              {need ? "Throw a ball" : "Catch it"}
            </span>
            <small className="offer-price">
              {need ? `d20 · ${need}+` : "drink 1"}
              {old ? ` · ${old.title} goes` : ""}
            </small>
          </span>
        </button>
      )}
      <button
        className="card-choice-option offer-plaque offer-pass"
        aria-label={`Let ${card.title} go`}
        onClick={onRelease}
      >
        <span className="offer-goods" aria-hidden="true">
          <CrawlIcon name="door" theme={theme} className="offer-plain" />
        </span>
        <span className="offer-label">
          <span className="offer-name">Let it go</span>
        </span>
      </button>
    </>
  );
}

/** A caught Pokémon that can be sent into the battle face up: its type
 * beats the foe's, so its bonus joins the roll (2026-10-31; it won outright
 * before). */
function SendInPlaque({
  member,
  onSend,
  quest,
  card,
}: {
  member: CardDefinition;
  onSend: (id: string) => void;
  quest?: QuestState;
  card?: CardDefinition;
}) {
  const fx = sendInEffect(quest, card, member);
  const price =
    fx.bonus !== null
      ? fx.cancelsWeakness
        ? `+${fx.bonus} · cancels weakness`
        : `+${fx.bonus} to the roll`
      : "Advantage · roll ×2";
  return (
    <button
      className="card-choice-option loot-plaque send-plaque"
      aria-label={`Go, ${member.title}! ${sendInDoes(member, quest, card)}`}
      onClick={() => onSend(member.id)}
    >
      {member.type ? (
        <TypeMark type={member.type} />
      ) : member.ally ? (
        <AllyMark />
      ) : null}
      <span className="offer-label">
        <span className="offer-name">Go, {member.title}!</span>
        <small className="offer-price">{price}</small>
      </span>
    </button>
  );
}

/** A cut the rival made on the card in play that the table can call off
 * (Rivals Phase 2): pay them off with the newest item, or drink to keep an
 * ally they are poaching or to kick them out of the inn. */
interface RivalCounter {
  pay?: Loot;
  drink?: "poach" | "squat";
  /** Gary's Whistle (Rivals Phase 3). */
  hush?: true;
  run: () => void;
}
/** The counter for the card in play, if any. */
export function rivalCounter(
  session: SessionState,
  onRival: (answer: "pay" | "drink" | "hush") => void,
): RivalCounter | undefined {
  const cut = session.quest?.party?.rival?.cut;
  if (session.phase !== "revealed" || !cut) return undefined;
  // Gary's Whistle is free: blown first, once a region.
  if (canHush(session)) return { hush: true, run: () => onRival("hush") };
  if (cut === "redo") return undefined;
  if (cut === "poach" || cut === "squat")
    return { drink: cut, run: () => onRival("drink") };
  const pay = payOffItem(session);
  return pay ? { pay, run: () => onRival("pay") } : undefined;
}
const counterWords = (counter: RivalCounter, theme: CrawlTheme) =>
  counter.hush
    ? { name: "Whistle", does: "call them off" }
    : counter.pay
      ? { name: "Pay off", does: `give ${theme.loot[counter.pay].name}` }
      : {
          name: `Drink ${RIVAL_DRINKS}`,
          does: counter.drink === "poach" ? "keep your ally" : "kick them out",
        };
function RivalCounterPlaque({
  counter,
  theme,
}: {
  counter: RivalCounter;
  theme: CrawlTheme;
}) {
  const words = counterWords(counter, theme);
  return (
    <button
      className="card-choice-option loot-plaque rival-plaque"
      aria-label={`${words.name}: ${words.does}`}
      onClick={counter.run}
    >
      <CrawlIcon
        name={counter.pay ?? (counter.hush ? "trinket" : "ambush")}
        theme={theme}
      />
      <span className="offer-label">
        <span className="offer-name">{words.name}</span>
        <small className="offer-price">{words.does}</small>
      </span>
    </button>
  );
}
/** The rival holding the card in play (Rivals Phase 2): a won roll they
 * make the table roll again ("Ugh, again", or pay them off), or an invoice
 * to pay with a heart or an item before the card plays. */
export function RivalPlaques({
  session,
  theme,
  onRedo,
  onRival,
}: {
  session: SessionState;
  theme: CrawlTheme;
  onRedo: () => void;
  onRival: (answer: "pay" | "heart" | "item") => void;
}) {
  const party = session.quest!.party!;
  if (awaitingInvoice(session)) {
    const item = party.loot[party.loot.length - 1];
    return (
      <>
        <button
          className="card-choice-option offer-plaque offer-buy rival-heart"
          aria-label="Pay a heart"
          disabled={!canPayInvoice(session, "heart")}
          onClick={() => onRival("heart")}
        >
          <span className="offer-goods" aria-hidden="true">
            <CrawlIcon name="heart" theme={theme} />
          </span>
          <span className="offer-label">
            <span className="offer-name">Pay a heart</span>
          </span>
        </button>
        <button
          className="card-choice-option offer-plaque offer-buy rival-item"
          aria-label={
            item ? `Pay an item: ${theme.loot[item].name}` : "Pay an item"
          }
          disabled={!canPayInvoice(session, "item")}
          onClick={() => onRival("item")}
        >
          <span className="offer-goods" aria-hidden="true">
            <CrawlIcon name={item ?? "ambush"} theme={theme} />
          </span>
          <span className="offer-label">
            <span className="offer-name">Pay an item</span>
            {item && (
              <small className="offer-price">{theme.loot[item].name}</small>
            )}
          </span>
        </button>
      </>
    );
  }
  const pay = payOffItem(session);
  return (
    <>
      <button
        className="card-choice-option offer-plaque offer-loud rival-redo"
        aria-label="Ugh, again: roll it again. The new roll stands."
        onClick={onRedo}
      >
        <span className="offer-goods" aria-hidden="true">
          <CrawlIcon name="ambush" theme={theme} />
        </span>
        <span className="offer-label">
          <span className="offer-name">Ugh, again</span>
          <small className="offer-price">the new roll stands</small>
        </span>
      </button>
      {pay && (
        <button
          className="card-choice-option offer-plaque offer-buy rival-pay"
          aria-label={`Pay off: give ${theme.loot[pay].name} and keep the win`}
          onClick={() => onRival("pay")}
        >
          <span className="offer-goods" aria-hidden="true">
            <CrawlIcon name={pay} theme={theme} />
          </span>
          <span className="offer-label">
            <span className="offer-name">Pay off</span>
            <small className="offer-price">give {theme.loot[pay].name}</small>
          </span>
        </button>
      )}
    </>
  );
}

/** What sending caught Pokémon `member` in does: its bonus (plus canceling
 * weakness on d20) or type advantage on d6/2d6; it stays after a win and
 * faints for good after a loss. */
const sendInDoes = (
  member: CardDefinition,
  quest?: QuestState,
  card?: CardDefinition,
) => {
  const fx = sendInEffect(quest, card, member);
  if (member.ally)
    return `+${fx.bonus} to this roll. Win and they stay; lose and they die.`;
  if (fx.bonus !== null)
    return fx.cancelsWeakness
      ? `+${fx.bonus} to this roll and cancels weakness. Win and it stays; lose and it faints.`
      : `+${fx.bonus} to this roll. Win and it stays; lose and it faints.`;
  return "Type advantage (roll ×2, keep best). Win and it stays; lose and it faints.";
};
/** An ally's mark, in the Quest's own art (The Quest 2.0 Phase 4). */
function AllyMark() {
  return <CrawlIcon name="ally" theme={crawlTheme("dungeon")} />;
}

/** One optional action on a card (an item, a send-in), described
 * once so it can sit on the card's foot or in the "Use" sheet. */
export interface Extra extends ExtraShape {
  key: string;
  name: string;
  /** What it does here, for the sheet's row. */
  does: string;
  mark: ReactNode;
  run: () => void;
  /** The plaque already written for the card's foot. */
  plaque: ReactNode;
}

export function buildExtras(
  theme: CrawlTheme,
  {
    items,
    senders,
    onSpend,
    onSend,
    quest,
    card,
    counter,
  }: {
    items: readonly Loot[];
    senders: readonly CardDefinition[];
    quest?: QuestState;
    card?: CardDefinition;
    onSpend?: (item: Loot) => void;
    onSend?: (id: string) => void;
    /** Rivals Phase 2: a cut the table can call off on this card. */
    counter?: RivalCounter;
  },
): Extra[] {
  const out: Extra[] = items.map((item) => ({
    key: `item-${item}`,
    long: false,
    name: theme.loot[item].name,
    does: lootDoes(theme, item, quest),
    mark: <CrawlIcon name={item} theme={theme} />,
    run: () => onSpend?.(item),
    plaque: (
      <LootPlaque
        key={`item-${item}`}
        item={item}
        onUse={(i) => onSpend?.(i)}
        theme={theme}
      />
    ),
  }));
  for (const member of senders)
    out.push({
      key: `send-${member.id}`,
      long: true,
      name: `Go, ${member.title}!`,
      does: sendInDoes(member, quest, card),
      mark: member.type ? (
        <TypeMark type={member.type} />
      ) : member.ally ? (
        <CrawlIcon name="ally" theme={theme} />
      ) : null,
      run: () => onSend?.(member.id),
      plaque: (
        <SendInPlaque
          key={`send-${member.id}`}
          member={member}
          quest={quest}
          card={card}
          onSend={(id) => onSend?.(id)}
        />
      ),
    });
  if (counter) {
    const words = counterWords(counter, theme);
    out.push({
      key: "rival-counter",
      long: false,
      name: words.name,
      does: words.does,
      mark: (
        <CrawlIcon
          name={counter.pay ?? (counter.hush ? "trinket" : "ambush")}
          theme={theme}
        />
      ),
      run: counter.run,
      plaque: (
        <RivalCounterPlaque
          key="rival-counter"
          counter={counter}
          theme={theme}
        />
      ),
    });
  }
  return out;
}

/** A branching evolution folded into one plaque (2026-10-31, owner: never
 * more than three across): it names the price and opens a sheet of forms. */
export function FanPlaque({
  name,
  under,
  icon,
  count,
  onOpen,
  theme,
}: {
  name: string;
  under: string;
  icon: CrawlIconName;
  count: number;
  onOpen: () => void;
  theme: CrawlTheme;
}) {
  return (
    <button
      className="card-choice-option offer-plaque offer-buy fan-plaque"
      aria-haspopup="dialog"
      aria-label={`${name}, ${under}: pick one of ${count}`}
      onClick={onOpen}
    >
      <span className="offer-goods" aria-hidden="true">
        <CrawlIcon name={icon} theme={theme} />
      </span>
      <span className="offer-label">
        <span className="offer-name">{name}</span>
        <small className="offer-price">{under}</small>
      </span>
    </button>
  );
}

/** The one plaque for a card's optional actions when they don't all fit on
 * its foot: it opens the sheet below. */
export function UsePlaque({
  count,
  onOpen,
  theme,
}: {
  count: number;
  onOpen: () => void;
  theme: CrawlTheme;
}) {
  return (
    <button
      className="card-choice-option loot-plaque use-plaque"
      aria-haspopup="dialog"
      aria-label={`Use something: ${count} ready`}
      onClick={onOpen}
    >
      <CrawlIcon name="satchel" theme={theme} />
      <span className="offer-label">
        <span className="offer-name">Use</span>
        <small className="offer-price">{count} ready</small>
      </span>
    </button>
  );
}

/** The sheet behind "Use": a full-width row each, whatever the count, with
 * what it does. Taking one closes the sheet and plays it. */
export function ExtrasSheet({
  extras,
  onTake,
  onClose,
  title = "Use one",
}: {
  extras: readonly Extra[];
  onTake: (extra: Extra) => void;
  onClose: () => void;
  /** The sheet's heading: "Use one", or a group's ("Evolve into"). */
  title?: string;
}) {
  return (
    <Modal title={title} onClose={onClose}>
      <div className="extras-sheet" role="group" aria-label={title}>
        {extras.map((extra) => (
          <button
            key={extra.key}
            className="extras-row"
            aria-label={`${extra.name}: ${extra.does}`}
            onClick={() => onTake(extra)}
          >
            <span className="extras-mark" aria-hidden="true">
              {extra.mark}
            </span>
            <strong>{extra.name}</strong>
            <span>{extra.does}</span>
          </button>
        ))}
      </div>
    </Modal>
  );
}

/** A push-your-luck win: cash out with every prize banked, or go again,
 * harder. */
export function PressPlaques({
  session,
  onCashOut,
  onPress,
  theme,
}: {
  session: SessionState;
  onCashOut: () => void;
  onPress: () => void;
  theme: CrawlTheme;
}) {
  const card = currentCardOf(session);
  // Dealer's Choice (2026-11-24): a pot of drinks in the plain modes.
  if (card.pot) {
    const pull = session.press ?? 0;
    const pot = card.pot[pull];
    const next = card.pot[pull + 1];
    return (
      <>
        <button
          className="card-choice-option offer-plaque offer-buy press-cash"
          aria-label={`Cash out: give ${pot}`}
          onClick={onCashOut}
        >
          <span className="offer-label">
            <span className="offer-name">Cash out</span>
            <small className="offer-price">Give {pot}</small>
          </span>
        </button>
        <button
          className="card-choice-option offer-plaque offer-loud press-again"
          aria-label={`Ride on: roll again for ${next}. Bust and you drink it.`}
          onClick={onPress}
        >
          <span className="offer-label">
            <span className="offer-name">Ride on</span>
            <small className="offer-price">For {next}</small>
          </span>
        </button>
      </>
    );
  }
  const banked = (session.quest?.party?.press ?? 0) + 1;
  const prizes = card.press!.prizes.slice(0, banked);
  const names = prizes.map((p) => theme.loot[p].name).join(", ");
  return (
    <>
      <button
        className="card-choice-option offer-plaque offer-buy press-cash"
        aria-label={`Cash out: ${names}`}
        onClick={onCashOut}
      >
        <span className="offer-goods" aria-hidden="true">
          {prizes.map((p, i) => (
            <CrawlIcon key={i} name={p} theme={theme} />
          ))}
        </span>
        <span className="offer-label">
          <span className="offer-name">Cash out</span>
        </span>
      </button>
      <button
        className="card-choice-option offer-plaque offer-loud press-again"
        aria-label={`Again: roll for the next prize, ${PRESS_STEP} lower. Lose and it all goes.`}
        onClick={onPress}
      >
        <span className="offer-goods" aria-hidden="true">
          <CrawlIcon name={card.press!.prizes[banked]} theme={theme} />
        </span>
        <span className="offer-label">
          <span className="offer-name">Again</span>
          <small className="offer-price">−{PRESS_STEP} to the roll</small>
        </span>
      </button>
    </>
  );
}

/** A won fight's spoils (2026-10-25): one plaque on the card opens the
 * sheet, which also opens by itself when the fight is won. */
export function SpoilsButton({
  onOpen,
  theme,
}: {
  onOpen: () => void;
  theme: CrawlTheme;
}) {
  const words = theme.equipment ?? EQUIPMENT;
  return (
    <button
      className="card-choice-option spoils-plaque"
      aria-haspopup="dialog"
      onClick={onOpen}
    >
      <span className="offer-goods" aria-hidden="true">
        <CrawlIcon name="trinket" theme={theme} />
      </span>
      <span className="offer-label">
        <span className="offer-name">{words.spoils}</span>
        <small className="offer-price">Pick one</small>
      </span>
    </button>
  );
}

/** The spoils sheet (2026-10-25): one row a piece, with its slot, power and
 * what it would replace, and "Keep my gear" when any would replace one.
 * Taking a row puts the card aside; closing the sheet leaves the choice
 * waiting on the card's plaque. */
export function SpoilsSheet({
  session,
  spoils,
  theme,
  onTake,
  onKeep,
  onClose,
}: {
  session: SessionState;
  spoils: readonly Boon[];
  theme: CrawlTheme;
  onTake: (index: number) => void;
  onKeep: () => void;
  onClose: () => void;
}) {
  const words = theme.equipment ?? EQUIPMENT;
  const olds = spoils.map((boon) => replaces(session.quest, boon));
  return (
    <Modal title={words.spoils} onClose={onClose}>
      <div className="spoils-sheet" role="group" aria-label={words.spoils}>
        {spoils.map((boon, i) => {
          const slot = boon.slot
            ? words.slots[boon.slot]
            : isLasting(boon)
              ? theme.words.trinkets
              : words.satchel;
          const old = olds[i]
            .map((o) => `${o.boon.name}: ${wornRules(o.boon)}`)
            .join(" And ");
          return (
            <button
              key={boon.name}
              className={`spoils-row gear-${boon.slot ?? (isLasting(boon) ? "trinket" : "satchel")}`}
              onClick={() => onTake(i)}
              aria-label={`Take the ${boon.name}, ${slot}: ${boon.rules}${old ? ` ${words.replaces} ${old}` : ""}`}
            >
              <CrawlIcon name={gearIcon(boon)} theme={theme} />
              <small className="spoils-slot">{slot}</small>
              <strong>{boon.name}</strong>
              <span>{boon.rules}</span>
              {olds[i].map((o) => (
                // The piece it would replace, as its own small card, so the
                // table sees what it gives up.
                <span key={o.key} className="spoils-worn">
                  <small className="spoils-worn-label">{words.replaces}</small>
                  <CrawlIcon name={gearIcon(o.boon)} theme={theme} />
                  <b>{o.boon.name}</b>
                  <span>{wornRules(o.boon)}</span>
                </span>
              ))}
            </button>
          );
        })}
        {olds.some((o) => o.length > 0) && (
          <button className="spoils-keep" onClick={onKeep}>
            {words.keep}
          </button>
        )}
      </div>
    </Modal>
  );
}
