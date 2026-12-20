"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ExternalLink, ShoppingBag, Sparkles } from "lucide-react";
import { optimizeRecipePantry } from "@/lib/api";
import type { PantryOptimizeResponse, RecipeProject } from "@/lib/types";

interface PantryBasketPanelProps {
  project: RecipeProject;
}

export function PantryBasketPanel({ project }: PantryBasketPanelProps) {
  const [owned, setOwned] = useState<string[]>([]);
  const [multiplier, setMultiplier] = useState<number>(1);
  const [result, setResult] = useState<PantryOptimizeResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const reqSeqRef = useRef(0);

  useEffect(() => {
    setOwned([]);
    setMultiplier(1);
    setResult(null);
    void runOptimize([], 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.id]);

  async function runOptimize(nextOwned: string[], nextMult: number) {
    const seq = ++reqSeqRef.current;
    setLoading(true);
    setError("");
    try {
      const data = await optimizeRecipePantry(project.id, nextOwned, nextMult);
      if (seq === reqSeqRef.current) {
        setResult(data);
      }
    } catch (err) {
      if (seq === reqSeqRef.current) {
        setError(err instanceof Error ? err.message : "Could not optimize pantry basket");
      }
    } finally {
      if (seq === reqSeqRef.current) {
        setLoading(false);
      }
    }
  }

  function toggleOwned(item: string) {
    const exists = owned.includes(item);
    const next = exists ? owned.filter((x) => x !== item) : [...owned, item];
    setOwned(next);
    void runOptimize(next, multiplier);
  }

  function changeBatch(nextMult: number) {
    setMultiplier(nextMult);
    void runOptimize(owned, nextMult);
  }

  return (
    <div style={{ display: "grid", gap: "1.25rem" }}>
      <div className="pan-check-layout">
        <div className="card">
          <div className="step-header">
            <span className="step-badge">
              <ShoppingBag size={14} aria-hidden="true" />
              Step 1: Check Your Kitchen Pantry
            </span>
            <span className="timestamp-badge">Batch: {multiplier}x</span>
          </div>

          <h3 className="step-title">What do you already have at home?</h3>
          <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.92rem" }}>
            Tick ingredients already in your kitchen. We compute exact pack sizes and compare
            single-app vs. split baskets across Blinkit, Zepto, and Swiggy Instamart.
          </p>

          <fieldset
            style={{
              border: "1px solid var(--border)",
              borderRadius: "12px",
              padding: "0.85rem",
              display: "grid",
              gap: "0.5rem",
            }}
          >
            <legend style={{ paddingInline: "0.4rem", fontSize: "0.85rem", fontWeight: 600 }}>
              Recipe Ingredients ({result?.all_ingredients.length ?? 0})
            </legend>
            {(result?.all_ingredients || []).map((ing) => {
              const isOwned = owned.includes(ing);
              return (
                <label
                  key={ing}
                  className="pantry-check-row"
                  style={{
                    color: isOwned ? "var(--text-muted)" : "var(--text-primary)",
                    textDecoration: isOwned ? "line-through" : "none",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={isOwned}
                    onChange={() => toggleOwned(ing)}
                    style={{ inlineSize: "18px", blockSize: "18px", accentColor: "var(--accent)" }}
                  />
                  <span>{ing}</span>
                  {isOwned && (
                    <span className="pill" style={{ marginInlineStart: "auto" }}>
                      <Check size={12} style={{ display: "inline", marginInlineEnd: 3 }} />
                      In pantry
                    </span>
                  )}
                </label>
              );
            })}
          </fieldset>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", alignItems: "center" }}>
            <span className="hint" style={{ marginInlineEnd: "0.4rem" }}>
              Family batch size:
            </span>
            {[1, 2, 3].map((m) => (
              <button
                key={m}
                type="button"
                className={`project-chip`}
                aria-pressed={multiplier === m}
                onClick={() => changeBatch(m)}
              >
                {m}x Batch
              </button>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="step-header">
            <span className="step-badge">
              <Sparkles size={14} aria-hidden="true" />
              Best Grocery Cart Split
            </span>
            {loading && <span className="timestamp-badge">Recalculating...</span>}
          </div>

          {error && (
            <div className="status-banner warning" role="alert">
              {error}
            </div>
          )}

          {result && (
            <>
              <div className="per-head-bar" aria-label="Per-head serving cost truth">
                <div>
                  <span className="stat-label">SERVING &amp; BUDGET TRUTH</span>
                  <strong className="per-head-value">
                    Serves {4 * multiplier} · ₹
                    {Math.round(
                      (result.split_recommended
                        ? result.split_total_inr
                        : result.platform_totals[0]?.total_inr ?? result.split_total_inr) /
                        (4 * multiplier),
                    )}
                    /person
                  </strong>
                </div>
                <span className="mcp-badge" title="Swiggy Instamart MCP endpoint">
                  mcp.swiggy.com/im
                </span>
              </div>

              <div className={`status-banner ${result.split_recommended ? "ready" : "info"}`}>
                <strong>{result.verdict}</strong>
                <p style={{ margin: "0.35rem 0 0", fontSize: "0.82rem", opacity: 0.9 }}>
                  {result.pricing_note}
                </p>
              </div>

              <div className="cost-chart" aria-label="Visual platform cost comparison">
                {(() => {
                  const maxTotal = Math.max(
                    ...result.platform_totals.map((p) => p.total_inr),
                    result.split_total_inr,
                    1,
                  );
                  return (
                    <>
                      {result.platform_totals.map((plat, idx) => {
                        const itemsPct = (plat.items_subtotal_inr / maxTotal) * 100;
                        const feePct =
                          ((plat.delivery_fee_inr + plat.handling_fee_inr) / maxTotal) * 100;
                        return (
                          <div key={`bar-${plat.platform_id}`} className="cost-bar-row">
                            <div className="cost-bar-label">
                              <span>{plat.platform_name}</span>
                              <strong>₹{plat.total_inr.toFixed(0)}</strong>
                            </div>
                            <div className="cost-bar-track">
                              <div
                                className={`cost-bar-items ${idx === 0 ? "best" : ""}`}
                                style={{ inlineSize: `${itemsPct}%` }}
                                title={`Items ₹${plat.items_subtotal_inr.toFixed(0)}`}
                              />
                              {feePct > 0 && (
                                <div
                                  className="cost-bar-fees"
                                  style={{ inlineSize: `${feePct}%` }}
                                  title={`Delivery + Handling ₹${(plat.delivery_fee_inr + plat.handling_fee_inr).toFixed(0)}`}
                                />
                              )}
                            </div>
                          </div>
                        );
                      })}
                      {result.split_recommended && (
                        <div className="cost-bar-row">
                          <div className="cost-bar-label">
                            <span style={{ color: "var(--sage)" }}>Optimal Split</span>
                            <strong style={{ color: "var(--sage)" }}>
                              ₹{result.split_total_inr.toFixed(0)}
                            </strong>
                          </div>
                          <div className="cost-bar-track">
                            <div
                              className="cost-bar-items split"
                              style={{
                                inlineSize: `${(result.split_total_inr / maxTotal) * 100}%`,
                              }}
                            />
                          </div>
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>

              <div className="steps-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))" }}>
                {result.platform_totals.map((plat, idx) => (
                  <div
                    key={plat.platform_id}
                    className="stat-box"
                    style={{
                      borderColor: idx === 0 && result.missing_ingredients.length > 0 ? "var(--accent)" : undefined,
                    }}
                  >
                    <div className="step-header">
                      <span className="stat-label">{plat.platform_name}</span>
                      <span className="timestamp-badge">~{plat.eta_min}m</span>
                    </div>
                    <div className="stat-value" style={{ fontSize: "1.3rem", marginBlock: "0.25rem" }}>
                      ₹{plat.total_inr.toFixed(0)}
                    </div>
                    <div className="hint">
                      Items ₹{plat.items_subtotal_inr.toFixed(0)} + Delivery ₹
                      {plat.delivery_fee_inr.toFixed(0)} + Handling ₹{plat.handling_fee_inr.toFixed(0)}
                    </div>
                  </div>
                ))}
              </div>

              {result.split_recommended && result.split_breakdown.length > 0 && (
                <div className="checkpoint-list">
                  <strong>Optimal Split Basket (₹{result.split_total_inr.toFixed(0)} total):</strong>
                  {result.split_breakdown.map((line) => (
                    <span key={line}>{line}</span>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {result && result.items.length > 0 && (
        <div className="steps-grid">
          {result.items.map((item) => (
            <article key={item.ingredient} className="card">
              <div className="step-header">
                <span className="step-badge">Need: {item.needed_label}</span>
                <span className="timestamp-badge">Best: {item.cheapest_platform}</span>
              </div>
              <h4 className="step-title">{item.normalized_name}</h4>
              <div style={{ display: "grid", gap: "0.5rem" }}>
                {item.options.map((opt) => (
                  <div
                    key={`${item.ingredient}-${opt.platform_id}`}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "0.65rem",
                      padding: "0.55rem 0.75rem",
                      borderRadius: "10px",
                      background: "var(--bg-elevated)",
                      border: "1px solid var(--border)",
                      fontSize: "0.85rem",
                    }}
                  >
                    <div>
                      <strong>{opt.platform_name}</strong> · {opt.packs_needed}x {opt.product_title}
                      <div className="hint">{opt.unit_price_label}</div>
                    </div>
                    <a
                      href={opt.search_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn"
                      style={{ minBlockSize: "34px", padding: "0.3rem 0.7rem", fontSize: "0.8rem" }}
                    >
                      ₹{opt.line_total_inr.toFixed(0)}
                      <ExternalLink size={12} aria-hidden="true" />
                    </a>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
