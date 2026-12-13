import { useEffect, useState } from "react";
import {
  MAX_CARDS_PER_PACK,
  MAX_CARD_RULES,
  MAX_CARD_TITLE,
  MAX_CUSTOM_PACKS,
  MAX_OUTCOME_TEXT,
  MAX_PACK_TITLE,
  MAX_SECRET_TEXT,
  makeCustomCardId,
  makeCustomPackId,
  type CustomCardInput,
  type CustomCardKind,
  type CustomPack,
} from "../app/custom-packs";
import { buildShareUrl } from "../app/pack-share";
import { QrCode } from "./QrCode";
import { Button, Modal } from "./UI";
import "../presentation/house-packs.css";

const KINDS: { id: CustomCardKind; label: string }[] = [
  { id: "plain", label: "Plain" },
  { id: "coin", label: "Coin" },
  { id: "d6", label: "d6" },
  { id: "d20", label: "d20" },
  { id: "secret", label: "Secret" },
];

type View =
  | { kind: "list" }
  | { kind: "edit"; editingId: string | null }
  | { kind: "share"; pack: CustomPack };

export function HousePackModal({
  packs,
  onSave,
  onSelectPack,
  onClose,
}: {
  packs: CustomPack[];
  onSave: (next: CustomPack[]) => void;
  onSelectPack?: (packId: string) => void;
  onClose: () => void;
}) {
  const [view, setView] = useState<View>({ kind: "list" });

  // Editor state.
  const [title, setTitle] = useState("");
  const [cards, setCards] = useState<CustomCardInput[]>([]);
  const [cardTitle, setCardTitle] = useState("");
  const [cardRules, setCardRules] = useState("");
  const [cardKind, setCardKind] = useState<CustomCardKind>("plain");
  const [highText, setHighText] = useState("");
  const [lowText, setLowText] = useState("");
  const [secretText, setSecretText] = useState("");
  const [error, setError] = useState("");

  // Share view state.
  const [shareUrl, setShareUrl] = useState("");
  const [copied, setCopied] = useState(false);

  const openNew = () => {
    setTitle("");
    setCards([]);
    setCardTitle("");
    setCardRules("");
    setCardKind("plain");
    setHighText("");
    setLowText("");
    setSecretText("");
    setError("");
    setView({ kind: "edit", editingId: null });
  };

  const openEdit = (pack: CustomPack) => {
    setTitle(pack.title);
    setCards(pack.cards);
    setCardTitle("");
    setCardRules("");
    setCardKind("plain");
    setHighText("");
    setLowText("");
    setSecretText("");
    setError("");
    setView({ kind: "edit", editingId: pack.id });
  };

  const addCard = () => {
    const t = cardTitle.trim();
    const r = cardRules.trim();
    if (!t || !r) {
      setError("Give the card a title and a rule.");
      return;
    }
    if (cards.length >= MAX_CARDS_PER_PACK) {
      setError(`Max ${MAX_CARDS_PER_PACK} cards per deck.`);
      return;
    }
    const next: CustomCardInput = {
      id: makeCustomCardId(t, cards),
      title: t.slice(0, MAX_CARD_TITLE),
      rules: r.slice(0, MAX_CARD_RULES),
      kind: cardKind,
      ...(cardKind === "secret"
        ? {
            secret:
              secretText.trim().slice(0, MAX_SECRET_TEXT) ||
              r.slice(0, MAX_SECRET_TEXT),
          }
        : {}),
      ...(cardKind === "coin" || cardKind === "d6" || cardKind === "d20"
        ? {
            ...(highText.trim()
              ? { highText: highText.trim().slice(0, MAX_OUTCOME_TEXT) }
              : {}),
            ...(lowText.trim()
              ? { lowText: lowText.trim().slice(0, MAX_OUTCOME_TEXT) }
              : {}),
          }
        : {}),
    };
    setCards((prev) => [...prev, next]);
    setCardTitle("");
    setCardRules("");
    setHighText("");
    setLowText("");
    setSecretText("");
    setCardKind("plain");
    setError("");
  };

  const removeCard = (id: string) =>
    setCards((prev) => prev.filter((c) => c.id !== id));

  const saveDeck = () => {
    if (view.kind !== "edit") return;
    const deckTitle = title.trim().slice(0, MAX_PACK_TITLE);
    if (!deckTitle) {
      setError("Name your deck first.");
      return;
    }
    // If the user typed a card and hit Save without clicking "Add card", include it!
    let finalCards = cards;
    if (cardTitle.trim() && cardRules.trim()) {
      const t = cardTitle.trim();
      const r = cardRules.trim();
      finalCards = [
        ...cards,
        {
          id: makeCustomCardId(t, cards),
          title: t.slice(0, MAX_CARD_TITLE),
          rules: r.slice(0, MAX_CARD_RULES),
          kind: cardKind,
          ...(cardKind === "secret"
            ? {
                secret:
                  secretText.trim().slice(0, MAX_SECRET_TEXT) ||
                  r.slice(0, MAX_SECRET_TEXT),
              }
            : {}),
          ...(cardKind === "coin" || cardKind === "d6" || cardKind === "d20"
            ? {
                ...(highText.trim()
                  ? { highText: highText.trim().slice(0, MAX_OUTCOME_TEXT) }
                  : {}),
                ...(lowText.trim()
                  ? { lowText: lowText.trim().slice(0, MAX_OUTCOME_TEXT) }
                  : {}),
              }
            : {}),
        },
      ];
    }
    if (!finalCards.length) {
      setError("Add at least one card.");
      return;
    }
    const id = view.editingId ?? makeCustomPackId(deckTitle, packs);
    const updated: CustomPack = {
      version: 1,
      id,
      title: deckTitle,
      cards: finalCards,
    };
    const next = view.editingId
      ? packs.map((p) => (p.id === view.editingId ? updated : p))
      : [...packs, updated];
    onSave(next);
    if (!view.editingId) onSelectPack?.(id);
    setView({ kind: "list" });
  };

  const deleteDeck = (id: string) => {
    onSave(packs.filter((p) => p.id !== id));
  };

  useEffect(() => {
    if (view.kind !== "share") return;
    let live = true;
    setShareUrl("");
    setCopied(false);
    void buildShareUrl(view.pack).then((url) => {
      if (live) setShareUrl(url);
    });
    return () => {
      live = false;
    };
  }, [view]);

  const copyShare = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const nativeShare = async (pack: CustomPack) => {
    if (!shareUrl) return;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `Side Quest — ${pack.title}`,
          text: `Add "${pack.title}" (${pack.cards.length} cards) to Side Quest:`,
          url: shareUrl,
        });
        return;
      }
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
    }
    await copyShare();
  };

  const modalTitle =
    view.kind === "list"
      ? "House Rules"
      : view.kind === "share"
        ? `Share ${view.pack.title}`
        : view.editingId
          ? "Edit deck"
          : "New House Deck";

  return (
    <Modal title={modalTitle} onClose={onClose}>
      <div className="house-body">
        {view.kind === "list" && (
          <>
            {packs.length === 0 ? (
              <p className="house-empty">
                Build your own deck of inside jokes, coin flips, rolls, or
                secrets — then beam it to friends with a QR code.
              </p>
            ) : (
              <div className="house-list">
                {packs.map((pack) => (
                  <div key={pack.id} className="house-row">
                    <div className="house-row-info">
                      <strong>{pack.title}</strong>
                      <small>
                        {pack.cards.length}{" "}
                        {pack.cards.length === 1 ? "card" : "cards"}
                      </small>
                    </div>
                    <div className="house-row-actions">
                      <button
                        type="button"
                        className="house-mini"
                        onClick={() => openEdit(pack)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="house-mini"
                        onClick={() => setView({ kind: "share", pack })}
                      >
                        QR
                      </button>
                      <button
                        type="button"
                        className="house-mini danger"
                        aria-label={`Delete ${pack.title}`}
                        onClick={() => deleteDeck(pack.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="house-actions">
              {packs.length < MAX_CUSTOM_PACKS && (
                <Button onClick={openNew}>New House Deck</Button>
              )}
              <Button variant="text-button" onClick={onClose}>
                Done
              </Button>
            </div>
          </>
        )}

        {view.kind === "edit" && (
          <>
            <div className="house-field">
              <label htmlFor="house-deck-title">Deck name</label>
              <input
                id="house-deck-title"
                className="house-input"
                maxLength={MAX_PACK_TITLE}
                placeholder="Friday Night"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            {cards.length > 0 && (
              <div className="house-card-list" aria-label="Cards in deck">
                {cards.map((c) => (
                  <div key={c.id} className="house-card-item">
                    <div>
                      <strong>
                        {c.title}
                        {c.kind !== "plain" && (
                          <span className="house-tag">{c.kind}</span>
                        )}
                      </strong>
                      <small>{c.rules}</small>
                    </div>
                    <button
                      type="button"
                      className="house-mini danger"
                      aria-label={`Remove ${c.title}`}
                      onClick={() => removeCard(c.id)}
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="house-composer">
              <div className="house-field">
                <label htmlFor="house-card-title">Card title</label>
                <input
                  id="house-card-title"
                  className="house-input"
                  maxLength={MAX_CARD_TITLE}
                  placeholder="Group Tax"
                  value={cardTitle}
                  onChange={(e) => setCardTitle(e.target.value)}
                />
              </div>
              <div className="house-field">
                <label htmlFor="house-card-rules">Rule</label>
                <textarea
                  id="house-card-rules"
                  className="house-input"
                  maxLength={MAX_CARD_RULES}
                  placeholder="Everyone wearing black takes 2."
                  value={cardRules}
                  onChange={(e) => setCardRules(e.target.value)}
                />
              </div>
              <div className="house-field">
                <label>Card type</label>
                <div className="house-kinds" role="group" aria-label="Card type">
                  {KINDS.map((k) => (
                    <button
                      key={k.id}
                      type="button"
                      className="house-kind"
                      aria-pressed={cardKind === k.id}
                      onClick={() => setCardKind(k.id)}
                    >
                      {k.label}
                    </button>
                  ))}
                </div>
              </div>
              {cardKind === "secret" && (
                <div className="house-field">
                  <label htmlFor="house-secret-text">Hold-to-read secret</label>
                  <input
                    id="house-secret-text"
                    className="house-input"
                    maxLength={MAX_SECRET_TEXT}
                    placeholder="Who here would survive least in a horror movie?"
                    value={secretText}
                    onChange={(e) => setSecretText(e.target.value)}
                  />
                </div>
              )}
              {(cardKind === "coin" ||
                cardKind === "d6" ||
                cardKind === "d20") && (
                <>
                  <div className="house-field">
                    <label htmlFor="house-high-text">
                      {cardKind === "coin"
                        ? "Heads outcome (optional)"
                        : "High roll outcome (optional)"}
                    </label>
                    <input
                      id="house-high-text"
                      className="house-input"
                      maxLength={MAX_OUTCOME_TEXT}
                      placeholder={
                        cardKind === "coin"
                          ? "Heads. Give 2."
                          : "High ({total}). Give 2."
                      }
                      value={highText}
                      onChange={(e) => setHighText(e.target.value)}
                    />
                  </div>
                  <div className="house-field">
                    <label htmlFor="house-low-text">
                      {cardKind === "coin"
                        ? "Tails outcome (optional)"
                        : "Low roll outcome (optional)"}
                    </label>
                    <input
                      id="house-low-text"
                      className="house-input"
                      maxLength={MAX_OUTCOME_TEXT}
                      placeholder={
                        cardKind === "coin"
                          ? "Tails. Drink 2."
                          : "Low ({total}). Drink 2."
                      }
                      value={lowText}
                      onChange={(e) => setLowText(e.target.value)}
                    />
                  </div>
                </>
              )}
              <button
                type="button"
                className="house-mini"
                onClick={addCard}
              >
                Add card
              </button>
            </div>

            {error && (
              <p className="house-error" role="alert">
                {error}
              </p>
            )}

            <div className="house-actions">
              <Button onClick={saveDeck}>Save deck</Button>
              <Button
                variant="text-button"
                onClick={() => setView({ kind: "list" })}
              >
                Back
              </Button>
            </div>
          </>
        )}

        {view.kind === "share" && (
          <>
            <div className="house-qr-wrap">
              {shareUrl ? (
                <QrCode
                  value={shareUrl}
                  label={`QR code for ${view.pack.title}`}
                />
              ) : (
                <p className="house-qr-note">Building QR code…</p>
              )}
              <p className="house-qr-note">
                Scan with an iPhone or iPad camera to add {view.pack.title} (
                {view.pack.cards.length}{" "}
                {view.pack.cards.length === 1 ? "card" : "cards"}).
              </p>
            </div>
            <div className="house-actions">
              <Button
                disabled={!shareUrl}
                onClick={() => void nativeShare(view.pack)}
              >
                Share link
              </Button>
              <Button
                variant="text-button"
                disabled={!shareUrl}
                onClick={() => void copyShare()}
              >
                {copied ? "Link copied ✓" : "Copy link"}
              </Button>
              <Button
                variant="text-button"
                onClick={() => setView({ kind: "list" })}
              >
                Back
              </Button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}

/** Clean import preview modal opened when someone scans a House Rules QR code
 * or taps a `#import=...` link. */
export function ImportPackModal({
  pack,
  exists,
  onImport,
  onClose,
}: {
  pack: CustomPack;
  exists: boolean;
  onImport: () => void;
  onClose: () => void;
}) {
  return (
    <Modal title="House Deck Shared" onClose={onClose}>
      <div className="house-body">
        <div className="house-preview-head">
          <strong>{pack.title}</strong>
          <small>
            {pack.cards.length} {pack.cards.length === 1 ? "card" : "cards"}
            {exists ? " · updates existing deck" : ""}
          </small>
        </div>
        <div className="house-preview">
          {pack.cards.slice(0, 4).map((c) => (
            <div key={c.id} className="house-card-item">
              <div>
                <strong>
                  {c.title}
                  {c.kind !== "plain" && (
                    <span className="house-tag">{c.kind}</span>
                  )}
                </strong>
                <small>{c.rules}</small>
              </div>
            </div>
          ))}
          {pack.cards.length > 4 && (
            <p className="house-qr-note">
              …and {pack.cards.length - 4} more.
            </p>
          )}
        </div>
        <div className="house-actions">
          <Button onClick={onImport}>
            {exists ? "Update deck" : "Add deck"}
          </Button>
          <Button variant="text-button" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </div>
    </Modal>
  );
}

export default HousePackModal;
