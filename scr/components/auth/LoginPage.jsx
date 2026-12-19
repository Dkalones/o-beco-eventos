import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { LockKeyhole, UserRound } from "lucide-react";
import db from "@/api/base44Client";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

export function LoginPage() {
  const [username,setUsername]=useState(""); const [password,setPassword]=useState("");
  const [error,setError]=useState(""); const [busy,setBusy]=useState(false); const navigate=useNavigate();
  async function submit(e){e.preventDefault();setBusy(true);setError("");try{await db.auth.login(username,password);window.location.href="/";}catch(err){setError(err.message||"Não foi possível entrar.");setBusy(false);}}
  return <AuthLayout icon={LockKeyhole} title="Entrar" subtitle="Acesse sua conta com usuário e senha.">
    <form onSubmit={submit} className="space-y-4">
      <div className="space-y-2"><Label htmlFor="username">Usuário</Label><div className="relative"><UserRound className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"/><Input id="username" autoComplete="username" className="h-12 pl-10" value={username} onChange={e=>setUsername(e.target.value)} placeholder="Seu usuário" required/></div></div>
      <div className="space-y-2"><Label htmlFor="password">Senha</Label><div className="relative"><LockKeyhole className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"/><Input id="password" type="password" autoComplete="current-password" className="h-12 pl-10" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Sua senha" required/></div></div>
      {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button type="submit" className="h-12 w-full" disabled={busy}>{busy?"Entrando...":"Entrar"}</Button>
      <p className="text-center text-sm text-muted-foreground">Ainda não tem conta? <a className="font-medium text-primary hover:underline" href="/register">Criar usuário</a></p>
    </form>
  </AuthLayout>;
}
