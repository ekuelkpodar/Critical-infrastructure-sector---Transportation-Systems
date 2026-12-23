"use client";
import { useState } from "react";
import Link from "next/link";
import { Badge, Button, Card, CardTitle, EmptyState, ErrorState, Field, Loading, cx, inputClass } from "@atlas/ui";
import { useApp } from "@/components/Providers";
import { apiGet, apiSend, useApi } from "@/lib/client";

const NEXT: Record<string, string[]> = { draft: ["validated"], validated: ["reviewed", "draft"], reviewed: ["approved", "draft"], approved: ["published", "draft"], published: [], archived: [] };
const ACTION: Record<string, string> = { correct: "Correct the text", retract: "Withdraw the record", restore: "Bring it back" };

/** Corrections and withdrawals. A change moves one step at a time and the public page follows only the last step. */
function Revisions({ onDone }: { onDone: () => void }) {
  const list = useApi<{ items: any[]; role: string }>("/admin/revisions");
  const [key, setKey] = useState(""), [rec, setRec] = useState<any>(null), [action, setAction] = useState("correct"), [summary, setSummary] = useState(""), [reason, setReason] = useState(""), [msg, setMsg] = useState<string | null>(null);
  const attempt = async (f: () => Promise<string>) => { setMsg(null); try { setMsg(await f()); list.reload(); onDone(); } catch (e: any) { setMsg(e.message); } };
  const open = () => attempt(async () => { const x = await apiGet<any>(`/admin/record?key=${encodeURIComponent(key.trim())}`); setRec(x); setSummary(x.summary); setAction(x.status === "archived" ? "restore" : "correct"); return `Opened “${x.name}”. It is ${x.status}.`; });
  const stage = () => attempt(async () => { await apiSend("POST", "/admin/revisions", { record_key: rec.key, action, reason, changes: action === "correct" ? { summary } : {} }); setRec(null); setReason(""); return "Added as a draft. The public page has not changed."; });
  const step = (id: number, target: string) => attempt(async () => { const x = await apiSend<any>("POST", `/admin/revisions/${id}/advance`, { target }); return `Revision ${x.revision} of ${x.record_key} is now ${x.status}.`; });
  return (
    <Card>
      <CardTitle sub="Draft, validated, reviewed, approved, published. Each step is logged with who, when and why.">Correct or withdraw a record</CardTitle>
      <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); open(); }}><div className="w-72"><Field label="Record key" htmlFor="rk" hint="For example term:ton-mile"><input id="rk" className={inputClass} value={key} onChange={(e) => setKey(e.target.value)} /></Field></div><Button type="submit">Open record</Button></form>
      {rec && <form className="mt-4 space-y-3 rounded-lg border border-line p-3" onSubmit={(e) => { e.preventDefault(); stage(); }}>
        <p className="text-sm"><span className="font-semibold">{rec.name}</span> <Badge>{rec.status}</Badge> <Link className="link" href={rec.route}>Public page</Link></p>
        <Field label="What to do" htmlFor="ra"><select id="ra" className={inputClass} value={action} onChange={(e) => setAction(e.target.value)}>{(rec.status === "archived" ? ["restore"] : ["correct", "retract"]).map((a) => <option key={a} value={a}>{ACTION[a]}</option>)}</select></Field>
        {action === "correct" && <Field label="Summary" htmlFor="rs"><textarea id="rs" rows={3} className={inputClass} value={summary} onChange={(e) => setSummary(e.target.value)} /></Field>}
        <Field label="Reason" htmlFor="rr" hint="This is kept in the audit log."><input id="rr" className={inputClass} minLength={5} required value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
        <Button type="submit" variant="primary">Add as draft</Button></form>}
      {msg && <p role="status" className="mt-3 rounded-md bg-surface-2 p-2 text-sm">{msg}</p>}
      {list.data && (list.data.items.length === 0 ? <p className="mt-3 text-sm text-muted">No revisions yet.</p> : <ul className="mt-4 max-h-96 divide-y divide-line overflow-y-auto text-sm">{list.data.items.map((x) => <li key={x.id} className="flex flex-wrap items-center gap-2 py-2"><span className="font-mono text-xs">{x.record_key}</span><span>revision {x.revision}: {ACTION[x.action]?.toLowerCase()}</span><Badge tone={x.status === "published" ? "positive" : "neutral"}>{x.status}</Badge><span className="text-xs text-muted">{x.reason}</span><span className="ml-auto flex gap-1.5">{(NEXT[x.status] ?? []).map((t) => <Button key={t} size="sm" variant={t === "draft" ? "ghost" : "secondary"} onClick={() => step(x.id, t)}>{t === "draft" ? "Send back" : `Mark ${t}`}</Button>)}</span></li>)}</ul>)}
    </Card>
  );
}

export function Admin() {
  const { me } = useApp();
  const reviewer = !!me?.authenticated && ["reviewer", "administrator"].includes(me.role);
  const staff = reviewer || me?.role === "research_contributor";
  const admin = me?.role === "administrator";
  const queue = useApi<{ items: any[]; can_publish: boolean }>(reviewer ? "/admin/review" : null);
  const users = useApi<{ roles: string[]; items: any[] }>(admin ? "/admin/users" : null);
  const audit = useApi<{ items: any[] }>(admin ? "/admin/audit?limit=60" : null);
  const [msg, setMsg] = useState<string | null>(null);
  if (me === null) return <Loading label="Checking session" rows={1} />;
  if (!staff) return <EmptyState title="Staff access needed" action={<Link href="/account" className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-accent-fg">Go to account</Link>}>This page is for contributors, reviewers and administrators. Roles are granted by an administrator, or from the command line with <code>atlas set-role</code>.</EmptyState>;

  async function decide(id: number, approve: boolean) { setMsg(null); try { await apiSend("POST", `/admin/review/${id}`, { approve }); queue.reload(); audit.reload(); setMsg(approve ? "Approved and published." : "Rejected."); } catch (e: any) { setMsg(e.message); } }
  async function setRole(id: number, role: string) { setMsg(null); try { await apiSend("PUT", `/admin/users/${id}/role`, { role }); users.reload(); audit.reload(); setMsg("Role updated."); } catch (e: any) { setMsg(e.message); } }

  return (
    <div className="space-y-5">
      {msg && <p role="status" className="rounded-md bg-surface-2 p-2 text-sm">{msg}</p>}
      <Revisions onDone={() => audit.reload()} />
      {reviewer && <Card>
        <CardTitle sub="New dataset versions wait here in the Validated state. Publishing makes them visible on the public site; rejecting keeps them out permanently.">Review queue</CardTitle>
        {queue.loading ? <Loading rows={1} /> : queue.error ? <ErrorState message={queue.error} onRetry={queue.reload} /> : queue.data!.items.length === 0 ? <p className="text-sm text-muted">The queue is empty. Run an ingestion command (for example <code>atlas ingest faf5</code>) to create an item.</p> : (
          <ul className="space-y-3">
            {queue.data!.items.map((it) => (
              <li key={it.id} className="rounded-lg border border-line p-3">
                <div className="flex flex-wrap items-center gap-2"><span className="font-medium">{it.title}</span><Badge tone={it.state === "pending" ? "caution" : it.state === "approved" ? "positive" : "danger"}>{it.state}</Badge><span className="text-xs text-muted">submitted {String(it.submitted_at).slice(0, 16).replace("T", " ")}</span></div>
                {it.quality && <dl className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">{Object.entries(it.quality).filter(([, v]) => typeof v !== "object").map(([k, v]) => <div key={k}><dt className="inline">{k.replace(/_/g, " ")}: </dt><dd className="num inline font-medium text-fg">{String(v)}</dd></div>)}</dl>}
                {it.quality?.rejections && Object.keys(it.quality.rejections).length > 0 && <p className="mt-1 text-xs text-caution">Rejected rows: {Object.entries(it.quality.rejections).map(([k, v]) => `${k} ${v}`).join(", ")}</p>}
                {it.notes && <p className="mt-1 text-xs text-muted">Notes: {it.notes}</p>}
                {it.state === "pending" && <div className="mt-2 flex flex-wrap gap-2"><Button size="sm" variant="primary" disabled={!queue.data!.can_publish} title={queue.data!.can_publish ? undefined : "Only an administrator can publish"} onClick={() => decide(it.id, true)}>Approve and publish</Button><Button size="sm" onClick={() => decide(it.id, false)}>Reject</Button></div>}
              </li>
            ))}
          </ul>
        )}
      </Card>}
      {admin && (
        <>
          <Card>
            <CardTitle sub="Self-registration grants only learner or assessment roles. Elevated roles are assigned here.">Users and roles</CardTitle>
            {users.loading ? <Loading rows={1} /> : users.error ? <ErrorState message={users.error} onRetry={users.reload} /> : (
              <div className="overflow-x-auto"><table className="w-full text-sm"><caption className="sr-only">Users</caption><thead className="text-left text-xs text-muted"><tr><th scope="col" className="py-1.5 pr-3">E-mail</th><th scope="col" className="py-1.5 pr-3">Name</th><th scope="col" className="py-1.5 pr-3">Role</th><th scope="col" className="py-1.5">Joined</th></tr></thead>
                <tbody>{users.data!.items.map((u) => <tr key={u.id} className="border-t border-line"><td className="py-1.5 pr-3">{u.email}</td><td className="py-1.5 pr-3">{u.display_name ?? "—"}</td>
                  <td className="py-1.5 pr-3"><label><span className="sr-only">Role for {u.email}</span><select className="rounded border border-line bg-surface px-2 py-1 text-sm" value={u.role} disabled={u.id === me!.id} onChange={(e) => setRole(u.id, e.target.value)}>{users.data!.roles.map((r) => <option key={r} value={r}>{r.replace(/_/g, " ")}</option>)}</select></label></td>
                  <td className="py-1.5 text-muted">{String(u.created_at).slice(0, 10)}</td></tr>)}</tbody></table></div>
            )}
          </Card>
          <Card>
            <CardTitle sub="Who did what, when and why. Private answers are never written here.">Audit log</CardTitle>
            {audit.loading ? <Loading rows={1} /> : audit.error ? <ErrorState message={audit.error} onRetry={audit.reload} /> : (
              <ul className="max-h-96 divide-y divide-line overflow-y-auto text-sm">{audit.data!.items.map((a) => <li key={a.id} className="flex flex-wrap items-baseline gap-x-3 py-1.5"><span className="num text-xs text-muted">{String(a.at).slice(0, 19).replace("T", " ")}</span><span className={cx("font-mono text-xs", /failed|reject|delete/.test(a.action) && "text-caution")}>{a.action}</span><span className="text-muted">{a.target ?? ""}</span><span className="ml-auto text-xs text-muted">{a.actor_role ?? "system"}{a.actor_id ? ` #${a.actor_id}` : ""}</span></li>)}</ul>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
