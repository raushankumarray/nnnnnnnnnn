"use client";

import React, { Suspense } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  CheckCircle2,
  XCircle,
  Loader2,
  History,
  ArrowRight,
  ShieldCheck,
  Receipt,
  RefreshCw,
  Download,
  Printer,
  Truck,
  FolderKanban,
  ExternalLink,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useUser, useFirestore, useDoc, useMemoFirebase } from "@/firebase";
import { doc } from "firebase/firestore";
import { downloadPaymentReceiptPdf } from "@/lib/receipt-pdf";

function OrderConfirmedContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId") || "";
  const { user, isUserLoading } = useUser();
  const db = useFirestore();

  const orderRef = useMemoFirebase(() => {
    if (!db || !orderId || !user) return null;
    return doc(db, "orders", orderId);
  }, [db, orderId, user]);

  const { data: order, isLoading: isOrderLoading } = useDoc(orderRef);

  if (isUserLoading || isOrderLoading) {
    return (
      <div className="flex-1 flex items-center justify-center py-32">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-6 py-32">
        <ShieldCheck className="w-14 h-14 text-primary" />
        <h1 className="text-3xl font-headline font-black">Sign In Required</h1>
        <p className="text-muted-foreground max-w-sm">
          Sign in to view your order confirmation and download your payment receipt.
        </p>
        <Link href="/login">
          <Button size="lg" className="rounded-full px-10 h-14 bg-primary text-white">
            Sign In
          </Button>
        </Link>
      </div>
    );
  }

  const isConfirmed =
    order &&
    order.paymentStatus === "success" &&
    order.orderStatus === "confirmed";

  if (!orderId || !order || !isConfirmed) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-20 w-full">
        <Card className="border border-red-200 bg-white shadow-xl rounded-[2.5rem]">
          <CardContent className="p-10 text-center space-y-6">
            <div className="w-20 h-20 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto">
              <XCircle className="w-10 h-10" />
            </div>
            <div className="space-y-2">
              <h1 className="text-3xl font-headline font-black text-slate-900">
                {order?.paymentStatus === "pending"
                  ? "Payment Pending Verification"
                  : "Order Not Confirmed"}
              </h1>
              <p className="text-muted-foreground text-base">
                {order?.paymentStatus === "pending"
                  ? "Your payment has been submitted. Once verified by Admin, your receipt bill will be ready to download here and on your Profile."
                  : order?.failureReason ||
                    "UPI payment has not succeeded for this order. Only verified UPI payments result in a downloadable receipt."}
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-4 pt-2">
              <Link href="/profile">
                <Button className="rounded-xl h-12 px-6 bg-primary text-white font-bold">
                  Track in Profile
                </Button>
              </Link>
              <Link href="/payment-history">
                <Button variant="outline" className="rounded-xl h-12 px-6">
                  <History className="w-4 h-4 mr-2" /> Payment History
                </Button>
              </Link>
              {order?.paymentStatus === "failed" && (
                <Link href="/checkout/payment">
                  <Button variant="outline" className="rounded-xl h-12 px-6">
                    <RefreshCw className="w-4 h-4 mr-2" /> Retry UPI Payment
                  </Button>
                </Link>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-6 py-12 w-full space-y-8">
      <Card className="border border-emerald-200 bg-white shadow-xl rounded-[2.5rem] overflow-hidden print:shadow-none print:border-slate-300">
        <div className="bg-emerald-600 text-white p-8 md:p-12 text-center space-y-4 print:bg-slate-900">
          <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center mx-auto print:hidden">
            <CheckCircle2 className="w-9 h-9 text-white" />
          </div>
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-100">
              NPB Media — Verified Payment Bill & Receipt
            </p>
            <h1 className="text-4xl md:text-5xl font-headline font-black">
              Order Confirmed
            </h1>
            <p className="text-sm text-emerald-50 font-medium">
              Order #{order.orderId} is verified and recorded in your account.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-2 print:hidden">
            <Button
              onClick={() => downloadPaymentReceiptPdf(order)}
              className="rounded-full h-12 px-7 bg-white text-emerald-700 hover:bg-emerald-50 font-black uppercase text-xs tracking-widest shadow-lg"
            >
              <Download className="w-4 h-4 mr-2" /> Download Receipt Bill (PDF)
            </Button>
            <Button
              onClick={() => window.print()}
              variant="outline"
              className="rounded-full h-12 px-6 bg-white/10 border-white/30 text-white hover:bg-white/20 font-black uppercase text-xs tracking-widest"
            >
              <Printer className="w-4 h-4 mr-2" /> Print Bill
            </Button>
          </div>
        </div>

        <CardContent className="p-8 md:p-12 space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm border-b border-slate-100 pb-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Customer Details
              </p>
              <p className="font-bold text-slate-900 mt-1">{order.customerName || user.displayName}</p>
              <p className="text-slate-600 text-xs">{order.customerEmail || user.email}</p>
              {order.customerPhone && <p className="text-slate-600 text-xs">{order.customerPhone}</p>}
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                UPI UTR Reference
              </p>
              <p className="font-mono font-bold text-slate-900 mt-1 tabular-nums">
                {order.utrNumber || order.transactionRef}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Merchant UPI: {order.merchantUpiId || "8877300114m@pnb"}
              </p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Transaction Ref
              </p>
              <p className="font-mono text-slate-700 mt-1">{order.transactionRef}</p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Verified At
              </p>
              <p className="font-medium text-slate-700 mt-1 tabular-nums">
                {new Date(order.confirmedAt || order.createdAt).toLocaleString("en-IN")}
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              <Receipt className="w-4 h-4 text-primary" /> Purchased Products & Modules
            </div>
            <div className="space-y-3">
              {Array.isArray(order.items) &&
                order.items.map((item: any, idx: number) => (
                  <div
                    key={idx}
                    className="flex justify-between items-center py-2 border-b border-slate-50 text-sm"
                  >
                    <span className="font-semibold text-slate-800">
                      {item.title} × {item.quantity}
                    </span>
                    <span className="font-bold text-slate-900 tabular-nums">
                      ₹{(Number(item.price) * Number(item.quantity)).toLocaleString("en-IN")}
                    </span>
                  </div>
                ))}
            </div>

            <div className="pt-4 space-y-2 text-sm">
              <div className="flex justify-between text-muted-foreground">
                <span>Subtotal</span>
                <span className="font-bold text-slate-900 tabular-nums">
                  ₹{Number(order.subtotal || 0).toLocaleString("en-IN")}
                </span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>GST (18%)</span>
                <span className="font-bold text-slate-900 tabular-nums">
                  ₹{Number(order.gst || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex justify-between items-baseline pt-3 border-t border-slate-100">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Total Paid via UPI
                </span>
                <span className="text-3xl font-headline font-black text-emerald-600 tabular-nums">
                  ₹{Number(order.totalAmount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          </div>

          {/* Fulfillment & Tracking Preview */}
          {(order.projectStage || order.courierPartner || order.dispatchStatus) && (
            <div className="p-6 rounded-3xl bg-slate-50 border border-slate-200 space-y-4">
              <p className="text-xs font-black uppercase tracking-widest text-slate-700">
                Live Fulfillment Status
              </p>
              {order.projectStage && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm font-bold">
                    <span className="flex items-center gap-2 text-slate-800">
                      <FolderKanban className="w-4 h-4 text-primary" /> Project: {order.projectStage}
                    </span>
                    <Badge className="bg-primary text-white border-none">
                      {Number(order.projectProgress || 0)}%
                    </Badge>
                  </div>
                  <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full transition-all"
                      style={{ width: `${Math.min(100, Math.max(0, Number(order.projectProgress || 0)))}%` }}
                    />
                  </div>
                </div>
              )}
              {(order.courierPartner || order.dispatchStatus) && (
                <div className="flex flex-wrap items-center justify-between gap-3 text-sm pt-2 border-t border-slate-200/70">
                  <span className="flex items-center gap-2 font-bold text-slate-800">
                    <Truck className="w-4 h-4 text-blue-600" />
                    {order.courierPartner || "Courier"} — {order.dispatchStatus || "Dispatched"}
                  </span>
                  {order.trackingNumber && (
                    <span className="font-mono text-xs bg-white px-3 py-1 rounded-lg border border-slate-200">
                      AWB: {order.trackingNumber}
                    </span>
                  )}
                  {order.trackingUrl && (
                    <a
                      href={order.trackingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-bold text-blue-600 hover:underline inline-flex items-center gap-1"
                    >
                      Track Shipment <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-4 pt-4 print:hidden">
            <Link href="/profile" className="flex-1">
              <Button className="w-full h-14 rounded-2xl bg-slate-900 hover:bg-primary text-white font-bold">
                Track Order in Profile <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
            <Link href="/payment-history" className="flex-1">
              <Button variant="outline" className="w-full h-14 rounded-2xl border-slate-200 font-bold">
                <History className="w-4 h-4 mr-2" /> Payment History
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function OrderConfirmedPage() {
  return (
    <main className="min-h-screen bg-slate-50 flex flex-col">
      <div className="print:hidden">
        <Navbar />
      </div>
      <section className="pt-28 pb-20 flex-1 flex flex-col justify-center print:pt-4 print:pb-4">
        <Suspense
          fallback={
            <div className="flex items-center justify-center py-32">
              <Loader2 className="w-10 h-10 animate-spin text-primary" />
            </div>
          }
        >
          <OrderConfirmedContent />
        </Suspense>
      </section>
      <div className="print:hidden">
        <Footer />
      </div>
    </main>
  );
}
