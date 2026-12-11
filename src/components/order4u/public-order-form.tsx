"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useTransition } from "react";

import { ProductInvoiceEditor } from "@/components/order4u/product-invoice-editor";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldLabel } from "@/components/ui/field-label";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { fmtThb } from "@/lib/format-money";
import {
  MAX_CUSTOMER_NOTE,
  MAX_ITEM_TITLE,
  MAX_NAME,
  MAX_QTY,
  MAX_URL,
  firstIssueMessage,
  publicCreateOrderSchema,
} from "@/lib/input-rules";
import { submitPublicOrder } from "@/server/actions/public-orders";

type DraftLine = {
  id: string;
  title: string;
  url: string;
  qty: string;
  price: string;
  marketplace: "shopee" | "lazada";
  customerNote: string;
};

function makeEmptyLine(id: string): DraftLine {
  return {
    id,
    title: "",
    url: "",
    qty: "1",
    price: "",
    marketplace: "shopee",
    customerNote: "",
  };
}

function numOrZero(raw: string): number {
  const n = Number(raw);
  return Number.isFinite(n) ? n : 0;
}

type PublicOrderFormProps = {
  shopSlug: string;
  portalToken: string;
  initialName: string;
  initialPhone: string;
  thbMmkRate: number;
  serviceFeePercent: number;
  paymentInstructions: string;
};

export function PublicOrderForm({
  shopSlug,
  portalToken,
  initialName,
  initialPhone,
  thbMmkRate,
  serviceFeePercent,
  paymentInstructions,
}: PublicOrderFormProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [customerName, setCustomerName] = useState(initialName);
  const [customerPhone, setCustomerPhone] = useState(initialPhone === "—" ? "" : initialPhone);
  const [lines, setLines] = useState<DraftLine[]>(() => [makeEmptyLine("line-1")]);
  const lineSeqRef = useRef(2);

  function addLine() {
    const id = `line-${lineSeqRef.current++}`;
    setLines((prev) => [...prev, makeEmptyLine(id)]);
  }

  function removeLine(index: number) {
    setLines((prev) => (prev.length > 1 ? prev.filter((_, idx) => idx !== index) : prev));
  }

  const quotedSubtotal = useMemo(
    () => lines.reduce((s, l) => s + numOrZero(l.price) * numOrZero(l.qty), 0),
    [lines],
  );

  function updateLine(index: number, patch: Partial<DraftLine>) {
    setLines((prev) => {
      const next = [...prev];
      next[index] = { ...next[index]!, ...patch };
      return next;
    });
  }

  function submit() {
    setError(null);
    const filledLines = lines.filter((l) => l.title.trim() || l.url.trim() || numOrZero(l.price) > 0);
    if (filledLines.length === 0) {
      setError("Add at least one item with a name and price.");
      return;
    }
    const checked = publicCreateOrderSchema.safeParse({
      shopSlug,
      portalToken,
      customerName,
      customerPhone,
      lines: filledLines.map((l) => ({
        title: l.title,
        url: l.url,
        qty: l.qty.trim() === "" ? 0 : numOrZero(l.qty),
        price: numOrZero(l.price),
        marketplace: l.marketplace,
        ...(l.customerNote.trim() ? { customerNote: l.customerNote.trim() } : {}),
      })),
    });
    if (!checked.success) {
      setError(firstIssueMessage(checked.error, "Check the form and try again."));
      return;
    }

    startTransition(async () => {
      const result = await submitPublicOrder(checked.data);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.push(`/o/${result.publicAccessToken}`);
      router.refresh();
    });
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Your details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <FieldLabel htmlFor="pub-name" required>
              Name
            </FieldLabel>
            <Input
              id="pub-name"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              maxLength={MAX_NAME}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="pub-phone">Phone (optional)</Label>
            <Input
              id="pub-phone"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="For delivery updates"
              maxLength={20}
            />
          </div>
        </CardContent>
      </Card>

      <div className="mt-4 space-y-4">
        {lines.map((line, i) => (
          <Card key={line.id}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-base">Item {i + 1}</CardTitle>
              {lines.length > 1 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => removeLine(i)}
                  aria-label={`Remove item ${i + 1}`}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                  <span className="ml-1">Remove</span>
                </Button>
              )}
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-2">
                <FieldLabel htmlFor={`pub-source-${line.id}`} required>
                  Source
                </FieldLabel>
                <select
                  id={`pub-source-${line.id}`}
                  className="h-11 w-full rounded-lg border border-input bg-background px-3 text-base md:text-sm"
                  value={line.marketplace}
                  onChange={(e) =>
                    updateLine(i, { marketplace: e.target.value === "lazada" ? "lazada" : "shopee" })
                  }
                >
                  <option value="shopee">Shopee</option>
                  <option value="lazada">Lazada</option>
                </select>
              </div>
              <div className="space-y-2">
                <FieldLabel htmlFor={`pub-url-${line.id}`}>Product URL (Shopee / Lazada)</FieldLabel>
                <Input
                  id={`pub-url-${line.id}`}
                  value={line.url}
                  onChange={(e) => updateLine(i, { url: e.target.value })}
                  placeholder="https://..."
                  maxLength={MAX_URL}
                />
              </div>
              <div className="space-y-2">
                <FieldLabel htmlFor={`pub-title-${line.id}`} required>
                  Item name
                </FieldLabel>
                <Input
                  id={`pub-title-${line.id}`}
                  value={line.title}
                  onChange={(e) => updateLine(i, { title: e.target.value })}
                  maxLength={MAX_ITEM_TITLE}
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="min-w-0 space-y-2">
                  <FieldLabel htmlFor={`pub-qty-${line.id}`} required>
                    Qty
                  </FieldLabel>
                  <Input
                    id={`pub-qty-${line.id}`}
                    type="number"
                    min={1}
                    max={MAX_QTY}
                    inputMode="numeric"
                    value={line.qty}
                    onChange={(e) => updateLine(i, { qty: e.target.value })}
                  />
                </div>
                <div className="min-w-0 space-y-2">
                  <FieldLabel htmlFor={`pub-price-${line.id}`} required>
                    Price (THB)
                  </FieldLabel>
                  <Input
                    id={`pub-price-${line.id}`}
                    type="number"
                    min={0.01}
                    step="0.01"
                    inputMode="decimal"
                    value={line.price}
                    onChange={(e) => updateLine(i, { price: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor={`pub-note-${line.id}`}>Notes or product options</Label>
                <textarea
                  id={`pub-note-${line.id}`}
                  className="flex min-h-[72px] w-full min-w-0 rounded-lg border border-input bg-background px-3 py-2 text-base md:text-sm"
                  value={line.customerNote}
                  onChange={(e) => updateLine(i, { customerNote: e.target.value })}
                  maxLength={MAX_CUSTOMER_NOTE}
                  placeholder="Size, color, variant…"
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Line total: {fmtThb(numOrZero(line.price) * numOrZero(line.qty))}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Button type="button" variant="outline" className="mt-4 w-full" onClick={addLine}>
        Add another item
      </Button>

      <Separator className="my-6" />

      <ProductInvoiceEditor
        thbSubtotal={quotedSubtotal}
        thbShipping={0}
        shippingReadOnly
        feeReadOnly
        feePercent={serviceFeePercent}
        rate={thbMmkRate}
        initialFeePercent={serviceFeePercent}
        title="Estimated total"
        lines={lines
          .filter((l) => l.title.trim())
          .map((l) => ({ title: l.title.trim(), qty: numOrZero(l.qty) || 1, price: numOrZero(l.price) }))}
      />

      {paymentInstructions.trim() && (
        <Card className="mt-4">
          <CardContent className="p-4 text-sm text-muted-foreground whitespace-pre-wrap">
            {paymentInstructions}
          </CardContent>
        </Card>
      )}

      {error && <p className="mt-4 text-sm text-destructive">{error}</p>}

      <Button type="button" className="mt-6 w-full" size="lg" onClick={submit} disabled={pending}>
        {pending ? "Placing order…" : "Place order"}
      </Button>
    </>
  );
}
