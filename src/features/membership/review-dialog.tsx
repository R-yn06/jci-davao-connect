"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { MEMBERSHIP_LABELS, type AccountRequest, type MembershipClass, type RoleRow } from "@/lib/types";
import { approveRequest, rejectRequest } from "./actions";

interface Props {
  request: AccountRequest;
  assignableRoles: RoleRow[];
}

export function ReviewDialog({ request, assignableRoles }: Props) {
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState<"approve" | "reject" | null>(null);
  const [cls, setCls] = useState<MembershipClass>(request.requested_class);
  const [roleKeys, setRoleKeys] = useState<string[]>([]);
  const [remarks, setRemarks] = useState("");
  const [pending, start] = useTransition();

  const toggleRole = (key: string) =>
    setRoleKeys((cur) => (cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key]));

  const run = () =>
    start(async () => {
      const res =
        confirm === "approve"
          ? await approveRequest({ request_id: request.id, assigned_class: cls, role_keys: roleKeys, remarks })
          : await rejectRequest({ request_id: request.id, remarks });
      setConfirm(null);
      if (res.ok) {
        toast.success(res.message);
        setOpen(false);
      } else {
        toast.error(res.message ?? res.fieldErrors?.remarks?.[0] ?? "Action failed.");
      }
    });

  const fullName = [request.first_name, request.middle_name, request.last_name].filter(Boolean).join(" ");

  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger render={<Button size="sm" variant="outline" className="min-h-9" />}>Review</DialogTrigger>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{fullName}</DialogTitle>
            <DialogDescription>{request.email} · {request.contact_number}</DialogDescription>
          </DialogHeader>

          <dl className="space-y-2 text-sm">
            <div><dt className="text-muted-foreground">Requested classification</dt><dd>{MEMBERSHIP_LABELS[request.requested_class]}</dd></div>
            {request.year_joined ? <div><dt className="text-muted-foreground">Year joined</dt><dd>{request.year_joined}</dd></div> : null}
            {request.professional_background ? <div><dt className="text-muted-foreground">Professional background</dt><dd>{request.professional_background}</dd></div> : null}
            <div><dt className="text-muted-foreground">Reason</dt><dd className="whitespace-pre-wrap">{request.reason}</dd></div>
          </dl>

          <div className="space-y-1.5">
            <Label htmlFor="cls">Assign classification</Label>
            <select
              id="cls"
              value={cls}
              onChange={(e) => setCls(e.target.value as MembershipClass)}
              className="h-11 w-full rounded-lg border bg-background px-3 text-sm"
            >
              {Object.entries(MEMBERSHIP_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>

          {assignableRoles.length > 0 ? (
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">Administrative roles (optional)</legend>
              {assignableRoles.map((r) => (
                <label key={r.key} className="flex min-h-9 items-center gap-2 text-sm">
                  <input type="checkbox" className="size-4" checked={roleKeys.includes(r.key)} onChange={() => toggleRole(r.key)} />
                  {r.name}
                </label>
              ))}
            </fieldset>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="remarks">Internal remarks</Label>
            <Textarea id="remarks" rows={3} value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Visible to reviewers only. Required to reject." />
          </div>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="destructive" className="h-11" onClick={() => setConfirm("reject")} disabled={pending || remarks.trim().length < 3}>Reject</Button>
            <Button className="h-11" onClick={() => setConfirm("approve")} disabled={pending}>Approve</Button>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirm !== null} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirm === "approve" ? "Approve this account?" : "Reject this request?"}</AlertDialogTitle>
            <AlertDialogDescription>
              {confirm === "approve"
                ? `${request.email} will receive an activation email and gain access as ${MEMBERSHIP_LABELS[cls]}.`
                : `${request.email} will not receive access. This is recorded in the audit log.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={run} disabled={pending}>
              {pending ? <Loader2 className="animate-spin" aria-hidden /> : null}
              {confirm === "approve" ? "Approve" : "Reject"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
