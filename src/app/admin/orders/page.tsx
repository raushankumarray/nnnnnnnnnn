"use client";

import React, { useState, useMemo } from "react";
import {
  useFirestore,
  useCollection,
  useMemoFirebase,
  updateDocumentNonBlocking,
  deleteDocumentNonBlocking,
} from "@/firebase";
import { collection, query, orderBy, doc } from "firebase/firestore";
import {
  Loader2,
  ShoppingBag,
  CheckCircle2,
  XCircle,
  Clock,
  User,
  Mail,
  Phone,
  Trash2,
  IndianRupee,
  Package,
  Search,
  ShieldCheck,
  Truck,
  FolderKanban,
  SlidersHorizontal,
  Plus,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

type OrderFilter = "all" | "pending" | "confirmed" | "failed";
type TrackingType = "project" | "courier" | "both";

const PROJECT_STAGES = [
  "Order Confirmed",
  "Requirement Analysis",
  "Design & Architecture",
  "Development in Progress",
  "Testing & QA",
  "Deployment Ready",
  "Completed / Live",
];

const DISPATCH_STATUSES = [
  "Packed",
  "Dispatched",
  "In Transit",
  "Out for Delivery",
  "Delivered",
];

const COURIER_PRESETS = ["BlueDart", "Delhivery", "DTDC", "India Post", "FedEx"];

export default function AdminOrdersPage() {
  const db = useFirestore();
  const { toast } = useToast();
  const [filter, setFilter] = useState<OrderFilter>("all");
  const [searchTerm, setSearchTerm] = useState("");

  // Tracking & Process Modal State
  const [trackingOrder, setTrackingOrder] = useState<any>(null);
  const [isTrackingOpen, setIsTrackingOpen] = useState(false);
  const [trackingForm, setTrackingForm] = useState({
    trackingType: "project" as TrackingType,
    projectStage: "Order Confirmed",
    projectProgress: 15,
    projectUrl: "",
    courierPartner: "",
    trackingNumber: "",
    dispatchStatus: "Packed",
    estimatedDelivery: "",
    trackingUrl: "",
    updateNote: "",
  });

  const ordersQuery = useMemoFirebase(() => {
    if (!db) return null;
    return query(collection(db, "orders"), orderBy("createdAt", "desc"));
  }, [db]);

  const { data: orders, isLoading } = useCollection(ordersQuery);

  const handleVerifyOrder = (order: any) => {
    if (!db) return;
    const orderRef = doc(db, "orders", order.id);
    const existingTimeline = Array.isArray(order.trackingTimeline)
      ? order.trackingTimeline
      : [];
    const verifiedEvent = {
      title: "Payment Verified",
      note: "UPI payment verified by administrator. Receipt unlocked.",
      stage: order.projectStage || "Order Confirmed",
      timestamp: new Date().toISOString(),
    };

    updateDocumentNonBlocking(orderRef, {
      paymentStatus: "success",
      orderStatus: "confirmed",
      verifiedByAdmin: true,
      confirmedAt: new Date().toISOString(),
      projectStage: order.projectStage || "Order Confirmed",
      projectProgress: typeof order.projectProgress === "number" ? order.projectProgress : 10,
      trackingTimeline: [verifiedEvent, ...existingTimeline],
    });
    toast({
      title: "Order Verified & Activated",
      description: `Order #${order.orderId || order.id} is verified. Customer can now download receipt and track progress.`,
    });
  };

  const handleRejectOrder = (order: any) => {
    if (!db) return;
    const orderRef = doc(db, "orders", order.id);
    updateDocumentNonBlocking(orderRef, {
      paymentStatus: "failed",
      orderStatus: "not_confirmed",
      verifiedByAdmin: false,
      failureReason: "Payment not verified by administrator.",
    });
    toast({
      variant: "destructive",
      title: "Order Marked Failed",
      description: `Order #${order.orderId || order.id} was rejected.`,
    });
  };

  const handleDeleteOrder = (id: string) => {
    if (!db) return;
    deleteDocumentNonBlocking(doc(db, "orders", id));
    toast({
      variant: "destructive",
      title: "Order Removed",
      description: "Order record deleted from registry.",
    });
  };

  const openTrackingModal = (order: any) => {
    setTrackingOrder(order);
    setTrackingForm({
      trackingType: (order.trackingType as TrackingType) || "project",
      projectStage: order.projectStage || "Requirement Analysis",
      projectProgress:
        typeof order.projectProgress === "number" ? order.projectProgress : 25,
      projectUrl: order.projectUrl || "",
      courierPartner: order.courierPartner || "",
      trackingNumber: order.trackingNumber || "",
      dispatchStatus: order.dispatchStatus || "Packed",
      estimatedDelivery: order.estimatedDelivery || "",
      trackingUrl: order.trackingUrl || "",
      updateNote: "",
    });
    setIsTrackingOpen(true);
  };

  const handleSaveTracking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!db || !trackingOrder) return;

    const existingTimeline = Array.isArray(trackingOrder.trackingTimeline)
      ? trackingOrder.trackingTimeline
      : [];

    const includeProject =
      trackingForm.trackingType === "project" || trackingForm.trackingType === "both";
    const includeCourier =
      trackingForm.trackingType === "courier" || trackingForm.trackingType === "both";

    const autoSummaryParts: string[] = [];
    if (includeProject) {
      autoSummaryParts.push(
        `Project: ${trackingForm.projectStage} (${trackingForm.projectProgress}%)`
      );
    }
    if (includeCourier) {
      autoSummaryParts.push(
        `Courier: ${trackingForm.courierPartner || "Partner"} — ${trackingForm.dispatchStatus}${
          trackingForm.trackingNumber ? ` (${trackingForm.trackingNumber})` : ""
        }`
      );
    }

    const newEntry = {
      title: includeCourier && !includeProject
        ? `Courier ${trackingForm.dispatchStatus}`
        : includeProject && !includeCourier
        ? trackingForm.projectStage
        : "Process & Dispatch Updated",
      note: trackingForm.updateNote.trim() || autoSummaryParts.join(" • "),
      stage: includeProject ? trackingForm.projectStage : trackingForm.dispatchStatus,
      timestamp: new Date().toISOString(),
    };

    const payload: Record<string, any> = {
      trackingType: trackingForm.trackingType,
      updatedAt: new Date().toISOString(),
      trackingTimeline: [newEntry, ...existingTimeline],
    };

    if (includeProject) {
      payload.projectStage = trackingForm.projectStage;
      payload.projectProgress = Number(trackingForm.projectProgress);
      payload.projectUrl = trackingForm.projectUrl.trim();
    }
    if (includeCourier) {
      payload.courierPartner = trackingForm.courierPartner.trim();
      payload.trackingNumber = trackingForm.trackingNumber.trim();
      payload.dispatchStatus = trackingForm.dispatchStatus;
      payload.estimatedDelivery = trackingForm.estimatedDelivery.trim();
      payload.trackingUrl = trackingForm.trackingUrl.trim();
    }

    updateDocumentNonBlocking(doc(db, "orders", trackingOrder.id), payload);
    toast({
      title: "Tracking Updated",
      description: `Customer #${trackingOrder.orderId || trackingOrder.id} can now view this live status on their Profile.`,
    });
    setIsTrackingOpen(false);
    setTrackingOrder(null);
  };

  const stats = useMemo(() => {
    const list = orders || [];
    const pending = list.filter((o: any) => o.paymentStatus === "pending").length;
    const confirmed = list.filter(
      (o: any) => o.paymentStatus === "success" && o.orderStatus === "confirmed"
    );
    const failed = list.filter((o: any) => o.paymentStatus === "failed").length;
    const revenue = confirmed.reduce((sum: number, o: any) => sum + Number(o.totalAmount || 0), 0);

    return {
      total: list.length,
      pending,
      confirmedCount: confirmed.length,
      failed,
      revenue,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    if (!orders) return [];
    return orders.filter((order: any) => {
      const isConfirmed =
        order.paymentStatus === "success" && order.orderStatus === "confirmed";
      const isFailed = order.paymentStatus === "failed";
      const isPending = !isConfirmed && !isFailed;

      const matchesFilter =
        filter === "all"
          ? true
          : filter === "confirmed"
          ? isConfirmed
          : filter === "failed"
          ? isFailed
          : isPending;

      const q = searchTerm.trim().toLowerCase();
      if (!q) return matchesFilter;

      const matchesQuery =
        String(order.orderId || order.id || "").toLowerCase().includes(q) ||
        String(order.customerName || "").toLowerCase().includes(q) ||
        String(order.customerEmail || "").toLowerCase().includes(q) ||
        String(order.transactionRef || "").toLowerCase().includes(q) ||
        String(order.utrNumber || "").toLowerCase().includes(q) ||
        String(order.courierPartner || "").toLowerCase().includes(q) ||
        String(order.trackingNumber || "").toLowerCase().includes(q) ||
        (Array.isArray(order.items) &&
          order.items.some((item: any) =>
            String(item.title || "").toLowerCase().includes(q)
          ));

      return matchesFilter && matchesQuery;
    });
  }, [orders, filter, searchTerm]);

  if (isLoading) {
    return (
      <div className="min-h-[calc(100vh-73px)] flex items-center justify-center bg-slate-950">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-10 animate-in fade-in duration-700">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-slate-800 pb-10">
        <div className="space-y-2">
          <h2 className="text-4xl font-headline font-black italic text-white uppercase tracking-tighter">
            Customer <span className="text-primary">Orders & Tracking</span>
          </h2>
          <p className="text-slate-500 text-[10px] font-black uppercase tracking-[0.3em]">
            Payment Verification, Project Process & Courier Dispatch Control
          </p>
        </div>
        <div className="px-6 py-3 bg-slate-900/50 border border-slate-800 rounded-2xl flex items-center gap-3">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
            Merchant UPI: 8877300114m@pnb
          </span>
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="bg-slate-900 border-slate-800 rounded-[2.5rem] hover:border-amber-500 transition-all duration-500 group">
          <CardContent className="p-8 flex items-center gap-6">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-500 group-hover:scale-110 transition-transform">
              <Clock className="w-7 h-7" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">
                Pending Verify
              </p>
              <h4 className="text-4xl font-headline font-black text-white">{stats.pending}</h4>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-900 border-slate-800 rounded-[2.5rem] hover:border-emerald-500 transition-all duration-500 group">
          <CardContent className="p-8 flex items-center gap-6">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-500 group-hover:scale-110 transition-transform">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">
                Verified Orders
              </p>
              <h4 className="text-4xl font-headline font-black text-white">
                {stats.confirmedCount}
              </h4>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-900 border-slate-800 rounded-[2.5rem] hover:border-red-500 transition-all duration-500 group">
          <CardContent className="p-8 flex items-center gap-6">
            <div className="w-14 h-14 rounded-2xl bg-red-500/10 flex items-center justify-center text-red-500 group-hover:scale-110 transition-transform">
              <XCircle className="w-7 h-7" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">
                Rejected / Failed
              </p>
              <h4 className="text-4xl font-headline font-black text-white">{stats.failed}</h4>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-900 border-slate-800 rounded-[2.5rem] hover:border-primary transition-all duration-500 group">
          <CardContent className="p-8 flex items-center gap-6">
            <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary group-hover:scale-110 transition-transform">
              <IndianRupee className="w-7 h-7" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">
                Verified Revenue
              </p>
              <h4 className="text-3xl font-headline font-black text-white">
                ₹{stats.revenue.toLocaleString("en-IN")}
              </h4>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2 bg-slate-900 p-1.5 rounded-2xl border border-slate-800 w-fit">
          {(
            [
              { key: "all", label: `All (${stats.total})` },
              { key: "pending", label: `Pending (${stats.pending})` },
              { key: "confirmed", label: `Verified (${stats.confirmedCount})` },
              { key: "failed", label: `Failed (${stats.failed})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={cn(
                "px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                filter === tab.key
                  ? "bg-primary text-white"
                  : "text-slate-400 hover:text-white"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-500 absolute left-4 top-1/2 -translate-y-1/2" />
          <Input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search order ID, customer, AWB, courier..."
            className="h-12 pl-11 rounded-2xl border-slate-800 bg-slate-900 text-white placeholder:text-slate-500"
          />
        </div>
      </div>

      {/* Orders Feed */}
      <div className="space-y-6">
        {filteredOrders.length > 0 ? (
          filteredOrders.map((order: any) => {
            const isConfirmed =
              order.paymentStatus === "success" && order.orderStatus === "confirmed";
            const isFailed = order.paymentStatus === "failed";

            return (
              <Card
                key={order.id}
                className="bg-slate-900/50 border-slate-800/50 rounded-[3rem] overflow-hidden group hover:bg-slate-900 transition-all duration-500"
              >
                <CardContent className="p-8 md:p-10">
                  <div className="flex flex-col lg:flex-row justify-between gap-8">
                    {/* Customer & Product Details */}
                    <div className="flex-1 space-y-6">
                      <div className="flex flex-wrap items-center gap-4">
                        <div className="w-14 h-14 rounded-2xl bg-slate-800 flex items-center justify-center text-primary border border-slate-700 shrink-0">
                          <ShoppingBag className="w-7 h-7" />
                        </div>
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-3">
                            <h3 className="text-2xl font-headline font-black italic text-white">
                              #{order.orderId || order.id}
                            </h3>
                            <Badge
                              className={cn(
                                "text-[9px] font-black uppercase tracking-widest border-none px-3 py-1",
                                isConfirmed
                                  ? "bg-emerald-600 text-white"
                                  : isFailed
                                  ? "bg-red-600 text-white"
                                  : "bg-amber-500 text-black"
                              )}
                            >
                              {isConfirmed
                                ? "Verified & Active"
                                : isFailed
                                ? "Payment Failed"
                                : "Pending Verification"}
                            </Badge>
                            {order.projectStage && (
                              <Badge className="bg-purple-600/20 text-purple-300 border border-purple-500/30 text-[9px] font-black uppercase tracking-widest px-3 py-1">
                                <FolderKanban className="w-3 h-3 mr-1 inline" />
                                {order.projectStage} ({Number(order.projectProgress || 0)}%)
                              </Badge>
                            )}
                            {(order.courierPartner || order.dispatchStatus) && (
                              <Badge className="bg-blue-600/20 text-blue-300 border border-blue-500/30 text-[9px] font-black uppercase tracking-widest px-3 py-1">
                                <Truck className="w-3 h-3 mr-1 inline" />
                                {order.courierPartner || "Courier"} · {order.dispatchStatus || "Packed"}
                              </Badge>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-5 text-slate-400 font-bold text-[11px]">
                            <span className="flex items-center gap-1.5">
                              <User className="w-3.5 h-3.5 text-primary" />{" "}
                              {order.customerName || "Customer"}
                            </span>
                            {order.customerEmail && (
                              <span className="flex items-center gap-1.5">
                                <Mail className="w-3.5 h-3.5 text-primary" />{" "}
                                {order.customerEmail}
                              </span>
                            )}
                            {order.customerPhone && (
                              <span className="flex items-center gap-1.5">
                                <Phone className="w-3.5 h-3.5 text-primary" />{" "}
                                {order.customerPhone}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Ordered Products List */}
                      <div className="p-6 bg-slate-950/60 rounded-3xl border border-slate-800 space-y-4">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black uppercase tracking-widest text-primary flex items-center gap-2">
                            <Package className="w-4 h-4" /> Ordered Products / Modules
                          </span>
                          <span className="text-xs font-mono text-slate-400">
                            {new Date(order.createdAt).toLocaleString("en-IN")}
                          </span>
                        </div>

                        <div className="divide-y divide-slate-800/80">
                          {Array.isArray(order.items) &&
                            order.items.map((item: any, idx: number) => (
                              <div
                                key={idx}
                                className="py-3 flex items-center justify-between text-sm"
                              >
                                <span className="font-bold text-white">
                                  {item.title} × {item.quantity}
                                </span>
                                <span className="font-black text-slate-300 tabular-nums">
                                  ₹{(Number(item.price) * Number(item.quantity)).toLocaleString("en-IN")}
                                </span>
                              </div>
                            ))}
                        </div>

                        <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-4 text-xs">
                          <div className="flex flex-wrap gap-4 text-slate-400 font-mono">
                            <span>Ref: {order.transactionRef || "N/A"}</span>
                            {order.utrNumber && (
                              <span className="text-emerald-400 font-bold">
                                UTR: {order.utrNumber}
                              </span>
                            )}
                            {order.trackingNumber && (
                              <span className="text-blue-400 font-bold">
                                AWB: {order.trackingNumber}
                              </span>
                            )}
                          </div>
                          <div className="text-right">
                            <span className="text-slate-500 mr-2 uppercase text-[10px] font-black">
                              Total Paid (incl. GST):
                            </span>
                            <span className="text-xl font-headline font-black text-primary">
                              ₹{Number(order.totalAmount || 0).toLocaleString("en-IN")}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Verification & Tracking Actions */}
                    <div className="flex flex-row flex-wrap lg:flex-col gap-3 shrink-0 lg:w-64 justify-end lg:justify-start">
                      {!isConfirmed && (
                        <Button
                          onClick={() => handleVerifyOrder(order)}
                          className="h-12 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-black uppercase tracking-widest px-6 justify-between border-none"
                        >
                          Verify & Activate <ShieldCheck className="w-4 h-4" />
                        </Button>
                      )}

                      <Button
                        onClick={() => openTrackingModal(order)}
                        className="h-12 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-black uppercase tracking-widest px-6 justify-between border-none"
                      >
                        Process & Dispatch <SlidersHorizontal className="w-4 h-4" />
                      </Button>

                      {!isFailed && !isConfirmed && (
                        <Button
                          onClick={() => handleRejectOrder(order)}
                          variant="outline"
                          className="h-12 rounded-2xl border-red-500/20 bg-red-500/5 text-red-400 hover:bg-red-500 hover:text-white text-[10px] font-black uppercase tracking-widest px-6 justify-between"
                        >
                          Reject Payment <XCircle className="w-4 h-4" />
                        </Button>
                      )}

                      <Button
                        onClick={() => handleDeleteOrder(order.id)}
                        variant="outline"
                        className="h-12 rounded-2xl border-destructive/20 bg-destructive/5 text-destructive hover:bg-destructive hover:text-white text-[10px] font-black uppercase tracking-widest px-6 justify-between mt-auto"
                      >
                        Purge Order <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })
        ) : (
          <div className="text-center py-32 space-y-6 bg-slate-900/20 rounded-[4rem] border-2 border-dashed border-slate-800">
            <div className="w-20 h-20 bg-slate-900 rounded-full flex items-center justify-center mx-auto shadow-xl">
              <ShoppingBag className="w-10 h-10 text-slate-700" />
            </div>
            <div className="space-y-2">
              <h3 className="text-2xl font-headline font-black italic text-slate-600 uppercase tracking-tighter">
                No Orders Found
              </h3>
              <p className="text-slate-500 text-[10px] font-black uppercase tracking-[0.3em]">
                Customer UPI payment orders will appear here for verification
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Project Process & Courier Dispatch Management Dialog */}
      <Dialog open={isTrackingOpen} onOpenChange={setIsTrackingOpen}>
        <DialogContent className="max-w-2xl bg-slate-950 border-slate-800 text-white rounded-[2.5rem] p-0 overflow-hidden">
          <DialogHeader className="p-8 border-b border-slate-800 bg-slate-900/70">
            <DialogTitle className="text-2xl font-headline font-black italic uppercase tracking-tighter">
              Process & <span className="text-primary">Dispatch Control</span>
            </DialogTitle>
            <p className="text-xs text-slate-400 font-medium">
              Order #{trackingOrder?.orderId || trackingOrder?.id} — Changes appear live on{" "}
              {trackingOrder?.customerName || "Customer"}&apos;s Profile
            </p>
          </DialogHeader>

          <form onSubmit={handleSaveTracking} className="p-8 space-y-6 max-h-[75vh] overflow-y-auto">
            {/* Tracking Mode Switcher */}
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Fulfillment Tracking Mode
              </Label>
              <div className="grid grid-cols-3 gap-3">
                {(
                  [
                    { key: "project", label: "Project Process", icon: FolderKanban },
                    { key: "courier", label: "Courier Dispatch", icon: Truck },
                    { key: "both", label: "Project + Courier", icon: Plus },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.key}
                    type="button"
                    onClick={() => setTrackingForm({ ...trackingForm, trackingType: mode.key })}
                    className={cn(
                      "p-3.5 rounded-2xl border text-xs font-black uppercase tracking-wider flex flex-col items-center gap-2 transition-all",
                      trackingForm.trackingType === mode.key
                        ? "bg-primary border-primary text-white shadow-lg"
                        : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
                    )}
                  >
                    <mode.icon className="w-4 h-4" />
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Project Section */}
            {(trackingForm.trackingType === "project" || trackingForm.trackingType === "both") && (
              <div className="p-6 rounded-3xl bg-slate-900/70 border border-slate-800 space-y-5">
                <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-primary">
                  <FolderKanban className="w-4 h-4" /> Project Process Status
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                      Current Project Stage
                    </Label>
                    <select
                      value={trackingForm.projectStage}
                      onChange={(e) =>
                        setTrackingForm({ ...trackingForm, projectStage: e.target.value })
                      }
                      className="w-full h-12 rounded-xl bg-slate-950 border border-slate-800 px-4 text-sm text-white"
                    >
                      {PROJECT_STAGES.map((stage) => (
                        <option key={stage} value={stage}>
                          {stage}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                      Progress ({trackingForm.projectProgress}%)
                    </Label>
                    <div className="flex items-center gap-3 h-12">
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={trackingForm.projectProgress}
                        onChange={(e) =>
                          setTrackingForm({
                            ...trackingForm,
                            projectProgress: Number(e.target.value),
                          })
                        }
                        className="flex-1 accent-primary"
                      />
                      <span className="font-mono font-bold text-sm w-12 text-right">
                        {trackingForm.projectProgress}%
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    Staging / Live Project Link (Optional)
                  </Label>
                  <Input
                    type="url"
                    value={trackingForm.projectUrl}
                    onChange={(e) =>
                      setTrackingForm({ ...trackingForm, projectUrl: e.target.value })
                    }
                    placeholder="https://staging.example.com"
                    className="h-11 bg-slate-950 border-slate-800 rounded-xl text-white"
                  />
                </div>
              </div>
            )}

            {/* Courier Dispatch Section */}
            {(trackingForm.trackingType === "courier" || trackingForm.trackingType === "both") && (
              <div className="p-6 rounded-3xl bg-slate-900/70 border border-slate-800 space-y-5">
                <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-blue-400">
                  <Truck className="w-4 h-4" /> Item Dispatch by Courier Partner
                </div>

                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    Courier Partner Name
                  </Label>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {COURIER_PRESETS.map((partner) => (
                      <button
                        key={partner}
                        type="button"
                        onClick={() =>
                          setTrackingForm({ ...trackingForm, courierPartner: partner })
                        }
                        className={cn(
                          "px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider border transition-all",
                          trackingForm.courierPartner === partner
                            ? "bg-blue-600 border-blue-500 text-white"
                            : "bg-slate-950 border-slate-800 text-slate-400 hover:text-white"
                        )}
                      >
                        {partner}
                      </button>
                    ))}
                  </div>
                  <Input
                    value={trackingForm.courierPartner}
                    onChange={(e) =>
                      setTrackingForm({ ...trackingForm, courierPartner: e.target.value })
                    }
                    placeholder="e.g., BlueDart, Delhivery, DTDC"
                    className="h-11 bg-slate-950 border-slate-800 rounded-xl text-white"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                      Dispatch Status
                    </Label>
                    <select
                      value={trackingForm.dispatchStatus}
                      onChange={(e) =>
                        setTrackingForm({ ...trackingForm, dispatchStatus: e.target.value })
                      }
                      className="w-full h-11 rounded-xl bg-slate-950 border border-slate-800 px-4 text-sm text-white"
                    >
                      {DISPATCH_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                      AWB / Tracking ID
                    </Label>
                    <Input
                      value={trackingForm.trackingNumber}
                      onChange={(e) =>
                        setTrackingForm({ ...trackingForm, trackingNumber: e.target.value })
                      }
                      placeholder="e.g., BD998812345IN"
                      className="h-11 bg-slate-950 border-slate-800 rounded-xl text-white font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                      Estimated Delivery Date
                    </Label>
                    <Input
                      type="date"
                      value={trackingForm.estimatedDelivery}
                      onChange={(e) =>
                        setTrackingForm({ ...trackingForm, estimatedDelivery: e.target.value })
                      }
                      className="h-11 bg-slate-950 border-slate-800 rounded-xl text-white"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                      Courier Tracking Link (Optional)
                    </Label>
                    <Input
                      type="url"
                      value={trackingForm.trackingUrl}
                      onChange={(e) =>
                        setTrackingForm({ ...trackingForm, trackingUrl: e.target.value })
                      }
                      placeholder="https://courier.com/track/..."
                      className="h-11 bg-slate-950 border-slate-800 rounded-xl text-white"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Process / Dispatch Timeline Note */}
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Status Update Note for Customer Timeline
              </Label>
              <Textarea
                value={trackingForm.updateNote}
                onChange={(e) =>
                  setTrackingForm({ ...trackingForm, updateNote: e.target.value })
                }
                placeholder="e.g., UI design finalized & handed over to dev team, or Dispatched via BlueDart from Patna Hub"
                className="bg-slate-900 border-slate-800 rounded-2xl text-white min-h-[80px]"
              />
            </div>

            <Button
              type="submit"
              className="w-full h-14 rounded-2xl bg-primary hover:bg-white hover:text-black text-white font-black uppercase tracking-widest text-xs"
            >
              Save & Push Live Status to Customer Account
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
