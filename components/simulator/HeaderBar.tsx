"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Download, Save, ShoppingBag, X } from "lucide-react";
import { CASE_TYPES, FINISHES, PHONES, formatPrice } from "@/lib/catalog";
import { CART_KEY, DRAFT_KEY, getConfig, readCart, type CartItem, type Draft } from "@/lib/designStorage";
import { selectPrice, useSim } from "@/lib/store";

export default function HeaderBar() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [receipt, setReceipt] = useState<{ count: number; total: number } | null>(null);
  const [cartError, setCartError] = useState("");
  const price = useSim(selectPrice);
  const actions = useSim((state) => state.actions);
  const message = useSim((state) => state.message);
  const setMessage = useSim((state) => state.setMessage);
  const subtotal = cart.reduce((sum, item) => sum + selectPrice(item.config), 0);

  useEffect(() => {
    try {
      setCart(readCart(localStorage.getItem(CART_KEY)));
    } catch {
      setCartError("The previous cart could not be recovered.");
    }
  }, []);

  function save() {
    if (!actions) return;
    const draft: Draft = { version: 1, config: getConfig(useSim.getState()), artwork: actions.serialize() };
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
      setMessage("Design saved in this browser.");
    } catch {
      setMessage("Could not save the design. Try using fewer photos or download the artwork.");
    }
  }

  function download() {
    if (!actions) return;
    const link = document.createElement("a");
    link.href = actions.render(720, "png");
    link.download = `caseme-${useSim.getState().phoneId}-artwork.png`;
    link.click();
    setMessage("Artwork PNG downloaded.");
  }

  function updateCart(next: CartItem[]) {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(next));
      setCartError("");
      setCart(next);
      return true;
    } catch {
      setCartError("The cart could not be updated in this browser.");
      return false;
    }
  }

  function openCart() {
    setReceipt(null);
    dialog.current?.showModal();
  }

  function addToCart() {
    if (!actions) return;
    const id = crypto.getRandomValues(new Uint32Array(2)).join("-");
    updateCart([...cart, { id, config: getConfig(useSim.getState()), thumbnail: actions.render(108, "webp") }]);
    openCart();
  }

  function placeDemoOrder() {
    if (cart.length && updateCart([])) setReceipt({ count: cart.length, total: subtotal });
  }

  return (
    <>
      <header className="studio-header">
        <div className="studio-header-row">
          <Link href="/" className="studio-home"><ArrowLeft size={16} aria-hidden="true" /> CaseMe</Link>
          <div className="studio-header-actions">
            <button className="studio-button" onClick={save} disabled={!actions}><Save size={16} aria-hidden="true" /> Save design</button>
            <button className="studio-button" onClick={download} disabled={!actions}><Download size={16} aria-hidden="true" /> Download PNG</button>
            <button className="studio-button" onClick={openCart}>
              <ShoppingBag size={16} aria-hidden="true" /> Cart{cart.length > 0 && ` (${cart.length})`}
            </button>
          </div>
        </div>
        <div className="studio-title-row">
          <h1>Case Studio</h1>
          <div className="studio-estimate">
            <div>
              <span>Estimated price</span>
              <strong data-testid="price">{formatPrice(price)}</strong>
            </div>
            <button className="studio-button studio-primary" onClick={addToCart} disabled={!actions}>Add to cart</button>
          </div>
        </div>
        <p className="studio-status" role="status">{message}</p>
      </header>

      <dialog ref={dialog} className="cart-dialog" aria-labelledby="cart-title">
        <div className="cart-heading">
          <h2 id="cart-title">{receipt ? "Demo order placed" : "Your cart"}</h2>
          <button className="studio-button icon-button" type="button" onClick={() => dialog.current?.close()} aria-label="Close cart">
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        {receipt ? (
          <>
            <p role="status">{receipt.count} {receipt.count === 1 ? "case" : "cases"} · {formatPrice(receipt.total)} demo total</p>
            <p className="cart-note">This was a school project demo. No payment was collected.</p>
            <button className="studio-button studio-primary" onClick={() => dialog.current?.close()}>Back to studio</button>
          </>
        ) : (
          <>
            {cart.length ? (
              <ul className="cart-items">
                {cart.map(({ id, config, thumbnail }) => {
                  const phone = PHONES.find((option) => option.id === config.phoneId)!;
                  const style = CASE_TYPES.find((option) => option.id === config.caseId)!;
                  const finish = FINISHES.find((option) => option.id === config.finishId)!;
                  return (
                    <li key={id}>
                      {/* The thumbnail is generated locally from the artwork canvas. */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={thumbnail} alt="" width={42} height={76} />
                      <div><strong>{phone.name}</strong><p>{style.name} · {finish.name}</p></div>
                      <div className="cart-item-end">
                        <strong>{formatPrice(selectPrice(config))}</strong>
                        <button className="text-action" onClick={() => updateCart(cart.filter((item) => item.id !== id))}
                          aria-label={`Remove ${phone.name} case`}>Remove</button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : <p>Your cart is empty. Add a case from the studio to see it here.</p>}
            {cartError && <p role="alert" className="cart-note">{cartError}</p>}
            {cart.length > 0 && (
              <>
                <p className="cart-total"><span>Estimated subtotal</span><strong>{formatPrice(subtotal)}</strong></p>
                <p className="cart-note">School project demo. No payment is required.</p>
                <button className="studio-button studio-primary" onClick={placeDemoOrder}>Place demo order</button>
              </>
            )}
          </>
        )}
      </dialog>
    </>
  );
}
