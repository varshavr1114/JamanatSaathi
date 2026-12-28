/** Simulated accounts, kept in this browser. There are no passwords, so this is not real authentication. */
import { PEOPLE } from './data';
import type { Role } from './types';
export interface Account { user: string; name: string; role: Role; seen: boolean; demo: boolean }
const KEY = 'jamanat-saathi-accounts-v1';
const DEMO: Account[] = [['jail.demo', 'sup'], ['lawyer.demo', 'dlsa'], ['utrc.demo', 'utrc']].map(([user, role]) => ({ user, role: role as Role, name: PEOPLE[role as Role].name, seen: false, demo: true }));
let list: Account[], current = '';
try { const x = JSON.parse(localStorage.getItem(KEY) ?? ''); list = x.list; current = x.current; if (!Array.isArray(list)) throw 0; } catch { list = DEMO.map((x) => ({ ...x })); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ list, current })); } catch { /* works for this visit only */ } };
export const accounts = () => list;
export const me = () => list.find((a) => a.user === current) ?? null;
export const lookup = (user: string) => list.find((a) => a.user === user.trim().toLowerCase()) ?? null;
export function enter(user: string) { current = user; save(); return me()!; }
export function leave() { current = ''; save(); }
export function markSeen(seen = true) { const a = me(); if (a) { a.seen = seen; save(); } }
export function signUp(name: string, user: string, role: Role): Account | string {
  user = user.trim().toLowerCase(); name = name.trim();
  if (name.length < 2) return 'Enter a name. Use a fictional one.';
  if (!/^[a-z0-9.]{3,20}$/.test(user)) return 'A username needs 3 to 20 letters, numbers or full stops.';
  if (lookup(user)) return 'That username is already used in this browser.';
  list.push({ user, name, role, seen: false, demo: false }); return enter(user);
}
