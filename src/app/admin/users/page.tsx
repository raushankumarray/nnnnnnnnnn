"use client";

import React, { useState, useMemo } from "react";
import {
  useFirestore,
  useCollection,
  useMemoFirebase,
  provisionFirebaseUserAccount,
  getFirebaseAuthErrorMessage,
} from "@/firebase";
import { collection, doc, setDoc, deleteDoc } from "firebase/firestore";
import {
  Users,
  UserPlus,
  Search,
  Mail,
  Phone,
  ShieldCheck,
  Loader2,
  Trash2,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

export default function AdminUsersPage() {
  const db = useFirestore();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    mobile: "",
    password: "",
  });

  const usersQuery = useMemoFirebase(() => {
    if (!db) return null;
    return collection(db, "users");
  }, [db]);

  const { data: users, isLoading } = useCollection(usersQuery);

  const filteredUsers = useMemo(() => {
    if (!users) return [];
    const q = searchTerm.trim().toLowerCase();
    const sorted = [...users].sort(
      (a: any, b: any) =>
        new Date(b.createdAt?.seconds ? b.createdAt.seconds * 1000 : b.createdAt || 0).getTime() -
        new Date(a.createdAt?.seconds ? a.createdAt.seconds * 1000 : a.createdAt || 0).getTime()
    );
    if (!q) return sorted;
    return sorted.filter(
      (u: any) =>
        String(u.fullName || "").toLowerCase().includes(q) ||
        String(u.email || "").toLowerCase().includes(q) ||
        String(u.mobile || "").toLowerCase().includes(q)
    );
  }, [users, searchTerm]);

  const handleManualCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    if (!db) return;
    if (formData.password.length < 6) {
      setCreateError("Password must be at least 6 characters.");
      return;
    }

    setIsCreating(true);
    try {
      const uid = await provisionFirebaseUserAccount(
        formData.email.trim(),
        formData.password,
        formData.fullName.trim()
      );

      await setDoc(
        doc(db, "users", uid),
        {
          id: uid,
          email: formData.email.trim(),
          fullName: formData.fullName.trim(),
          mobile: formData.mobile.trim(),
          provider: "admin_manual",
          createdAt: new Date().toISOString(),
        },
        { merge: true }
      );

      toast({
        title: "Account Created in Firebase",
        description: `${formData.fullName.trim()} can now sign in with ${formData.email.trim()}.`,
      });
      setFormData({ fullName: "", email: "", mobile: "", password: "" });
      setIsCreateOpen(false);
    } catch (err: any) {
      const msg = getFirebaseAuthErrorMessage(err);
      setCreateError(msg);
      toast({
        variant: "destructive",
        title: "Account Creation Failed",
        description: msg,
      });
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeleteUserDoc = async (uid: string) => {
    if (!db) return;
    try {
      await deleteDoc(doc(db, "users", uid));
      toast({
        variant: "destructive",
        title: "User Profile Removed",
        description: "User profile removed from directory.",
      });
    } catch {
      toast({
        variant: "destructive",
        title: "Delete Failed",
        description: "Could not remove user profile.",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-[calc(100vh-73px)] flex items-center justify-center bg-slate-950">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-10 animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-slate-800 pb-10">
        <div className="space-y-2">
          <h2 className="text-4xl font-headline font-black italic text-white uppercase tracking-tighter">
            User <span className="text-primary">Directory</span>
          </h2>
          <p className="text-slate-500 text-[10px] font-black uppercase tracking-[0.3em]">
            Manual & Firebase Account Management
          </p>
        </div>

        <Button
          onClick={() => {
            setCreateError(null);
            setIsCreateOpen(true);
          }}
          className="h-12 px-8 rounded-full bg-primary hover:bg-white hover:text-black text-white font-black uppercase text-[10px] tracking-widest transition-all"
        >
          <UserPlus className="w-4 h-4 mr-2" /> Create User Account
        </Button>
      </div>

      {/* Stats + Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="px-5 py-3 rounded-2xl bg-slate-900 border border-slate-800 flex items-center gap-3">
            <Users className="w-5 h-5 text-primary" />
            <span className="text-xs font-black uppercase tracking-widest text-white">
              Total Accounts: {users?.length || 0}
            </span>
          </div>
          <div className="px-5 py-3 rounded-2xl bg-slate-900 border border-slate-800 flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-500" />
            <span className="text-xs font-black uppercase tracking-widest text-slate-300">
              Google / Gmail:{" "}
              {users?.filter((u: any) => u.provider === "google").length || 0}
            </span>
          </div>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-500 absolute left-4 top-1/2 -translate-y-1/2" />
          <Input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search name, email, mobile..."
            className="h-12 pl-11 rounded-2xl border-slate-800 bg-slate-900 text-white placeholder:text-slate-500"
          />
        </div>
      </div>

      {/* Users Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredUsers.map((u: any) => (
          <Card
            key={u.id}
            className="bg-slate-900/60 border-slate-800 rounded-[2.5rem] hover:border-primary/40 transition-all"
          >
            <CardContent className="p-7 space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <h3 className="text-xl font-headline font-black italic text-white">
                    {u.fullName || "Registered User"}
                  </h3>
                  <Badge
                    className={cn(
                      "text-[9px] font-black uppercase tracking-widest border-none px-3 py-1",
                      u.provider === "google"
                        ? "bg-blue-600/20 text-blue-400"
                        : u.provider === "admin_manual"
                        ? "bg-purple-600/20 text-purple-400"
                        : "bg-emerald-600/20 text-emerald-400"
                    )}
                  >
                    {u.provider === "google"
                      ? "Gmail / Google"
                      : u.provider === "admin_manual"
                      ? "Manual Provisioned"
                      : "Email Signup"}
                  </Badge>
                </div>
                <Button
                  onClick={() => handleDeleteUserDoc(u.id)}
                  variant="ghost"
                  size="icon"
                  className="text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-xl"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>

              <div className="space-y-2 text-xs text-slate-400">
                <p className="flex items-center gap-2 font-medium text-slate-300 break-all">
                  <Mail className="w-3.5 h-3.5 text-primary shrink-0" /> {u.email}
                </p>
                {u.mobile && (
                  <p className="flex items-center gap-2 font-medium">
                    <Phone className="w-3.5 h-3.5 text-primary shrink-0" /> {u.mobile}
                  </p>
                )}
                <p className="flex items-center gap-2 text-[10px] font-mono text-slate-500">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> UID:{" "}
                  {String(u.id).slice(0, 14)}...
                </p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Create User Modal */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-w-lg bg-slate-950 border-slate-800 text-white rounded-[2.5rem] p-0 overflow-hidden">
          <DialogHeader className="p-8 border-b border-slate-800 bg-slate-900/60">
            <DialogTitle className="text-2xl font-headline font-black italic uppercase tracking-tighter">
              Create <span className="text-primary">Customer Account</span>
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleManualCreateUser} className="p-8 space-y-5">
            {createError && (
              <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 flex items-start gap-3 text-red-300 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{createError}</span>
              </div>
            )}

            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Full Name *
              </Label>
              <Input
                required
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                placeholder="Customer Full Name"
                className="h-12 bg-slate-900 border-slate-800 rounded-xl text-white"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Email / Gmail Address *
              </Label>
              <Input
                required
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="customer@gmail.com"
                className="h-12 bg-slate-900 border-slate-800 rounded-xl text-white"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Mobile Number
              </Label>
              <Input
                type="tel"
                value={formData.mobile}
                onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                placeholder="+91 98XXXXXXXX"
                className="h-12 bg-slate-900 border-slate-800 rounded-xl text-white"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Password (min 6 chars) *
              </Label>
              <div className="relative">
                <Input
                  required
                  minLength={6}
                  type={showPassword ? "text" : "password"}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder="Create password"
                  className="h-12 bg-slate-900 border-slate-800 rounded-xl text-white pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <Button
              disabled={isCreating}
              className="w-full h-14 rounded-2xl bg-primary hover:bg-white hover:text-black text-white font-black uppercase tracking-widest text-xs"
            >
              {isCreating ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                "Provision Firebase Account"
              )}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
