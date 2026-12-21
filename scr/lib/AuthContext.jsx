import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useMemo } from "react";
import db from "@/api/base44Client";
export const authQuery=queryOptions({queryKey:["auth","me"],queryFn:async()=>({user:await db.auth.me(),error:null}),staleTime:Infinity,retry:false});
const AuthContext=createContext(null);
export function AuthProvider({children}){const qc=useQueryClient();const {data,isPending}=useQuery({...authQuery,enabled:typeof window!=="undefined"});const value=useMemo(()=>({user:data?.user??null,isAuthenticated:!!data?.user,isLoadingAuth:isPending,authError:null,refresh:()=>qc.fetchQuery({...authQuery,staleTime:0}),logout:async()=>{await db.auth.logout();qc.setQueryData(authQuery.queryKey,{user:null,error:null});window.location.href="/login";},navigateToLogin:()=>{window.location.href="/login";}}),[data,isPending,qc]);return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>}
export function useAuth(){const ctx=useContext(AuthContext);if(!ctx)throw new Error("useAuth must be used within AuthProvider");return ctx;}
